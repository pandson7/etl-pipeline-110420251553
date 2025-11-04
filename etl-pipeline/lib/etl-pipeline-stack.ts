import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as glue from 'aws-cdk-lib/aws-glue';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class EtlPipelineStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '110420251553';

    // S3 Buckets
    const inputBucket = new s3.Bucket(this, `InputBucket${suffix}`, {
      bucketName: `etl-input-${suffix}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      cors: [{
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST, s3.HttpMethods.PUT],
        allowedOrigins: ['*'],
        allowedHeaders: ['*'],
      }],
    });

    const outputBucket = new s3.Bucket(this, `OutputBucket${suffix}`, {
      bucketName: `etl-output-${suffix}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // DynamoDB Tables
    const jobsTable = new dynamodb.Table(this, `JobsTable${suffix}`, {
      tableName: `etl-jobs-${suffix}`,
      partitionKey: { name: 'jobId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    jobsTable.addGlobalSecondaryIndex({
      indexName: 'status-index',
      partitionKey: { name: 'status', type: dynamodb.AttributeType.STRING },
      readCapacity: 5,
      writeCapacity: 5,
    });

    const filesTable = new dynamodb.Table(this, `FilesTable${suffix}`, {
      tableName: `etl-files-${suffix}`,
      partitionKey: { name: 'fileId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Glue Job Role
    const glueRole = new iam.Role(this, `GlueRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('glue.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSGlueServiceRole'),
      ],
    });

    inputBucket.grantReadWrite(glueRole);
    outputBucket.grantReadWrite(glueRole);
    jobsTable.grantReadWriteData(glueRole);
    filesTable.grantReadData(glueRole);

    // Glue Job
    const glueJob = new glue.CfnJob(this, `EtlJob${suffix}`, {
      name: `etl-parquet-to-json-${suffix}`,
      role: glueRole.roleArn,
      command: {
        name: 'glueetl',
        pythonVersion: '3',
        scriptLocation: `s3://${inputBucket.bucketName}/scripts/etl_job.py`,
      },
      defaultArguments: {
        '--job-language': 'python',
        '--JOB_NAME': `etl-parquet-to-json-${suffix}`,
        '--INPUT_BUCKET': inputBucket.bucketName,
        '--OUTPUT_BUCKET': outputBucket.bucketName,
        '--JOBS_TABLE': jobsTable.tableName,
      },
      maxCapacity: 2,
      glueVersion: '4.0',
    });

    // Lambda Functions
    const uploadFunction = new lambda.Function(this, `UploadFunction${suffix}`, {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
        const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
        const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');
        const { randomUUID } = require('crypto');

        const s3 = new S3Client({});
        const dynamodb = new DynamoDBClient({});

        exports.handler = async (event) => {
          try {
            const { fileName, fileSize } = JSON.parse(event.body);
            const fileId = randomUUID();
            
            const command = new PutObjectCommand({
              Bucket: process.env.INPUT_BUCKET,
              Key: \`uploads/\${fileId}/\${fileName}\`,
              ContentType: 'application/octet-stream',
            });
            
            const signedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
            
            await dynamodb.send(new PutItemCommand({
              TableName: process.env.FILES_TABLE,
              Item: {
                fileId: { S: fileId },
                fileName: { S: fileName },
                fileSize: { N: fileSize.toString() },
                uploadedAt: { S: new Date().toISOString() },
                s3Location: { S: \`s3://\${process.env.INPUT_BUCKET}/uploads/\${fileId}/\${fileName}\` },
                status: { S: 'UPLOADED' }
              }
            }));
            
            return {
              statusCode: 200,
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ signedUrl, fileId })
            };
          } catch (error) {
            return {
              statusCode: 500,
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ error: error.message })
            };
          }
        };
      `),
      environment: {
        INPUT_BUCKET: inputBucket.bucketName,
        FILES_TABLE: filesTable.tableName,
      },
    });

    const jobTriggerFunction = new lambda.Function(this, `JobTriggerFunction${suffix}`, {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { GlueClient, StartJobRunCommand } = require('@aws-sdk/client-glue');
        const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');
        const { randomUUID } = require('crypto');

        const glue = new GlueClient({});
        const dynamodb = new DynamoDBClient({});

        exports.handler = async (event) => {
          try {
            const { fileId } = JSON.parse(event.body);
            const jobId = randomUUID();
            
            const jobRun = await glue.send(new StartJobRunCommand({
              JobName: process.env.GLUE_JOB_NAME,
              Arguments: {
                '--FILE_ID': fileId,
                '--ETL_JOB_ID': jobId,
              }
            }));
            
            await dynamodb.send(new PutItemCommand({
              TableName: process.env.JOBS_TABLE,
              Item: {
                jobId: { S: jobId },
                fileId: { S: fileId },
                status: { S: 'RUNNING' },
                createdAt: { S: new Date().toISOString() },
                glueJobRunId: { S: jobRun.JobRunId }
              }
            }));
            
            return {
              statusCode: 200,
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ jobId, status: 'RUNNING' })
            };
          } catch (error) {
            return {
              statusCode: 500,
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ error: error.message })
            };
          }
        };
      `),
      environment: {
        GLUE_JOB_NAME: glueJob.name!,
        JOBS_TABLE: jobsTable.tableName,
      },
    });

    const jobsListFunction = new lambda.Function(this, `JobsListFunction${suffix}`, {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
        const { DynamoDBClient, ScanCommand, GetItemCommand } = require('@aws-sdk/client-dynamodb');
        const { marshall, unmarshall } = require('@aws-sdk/util-dynamodb');

        const dynamodb = new DynamoDBClient({});

        exports.handler = async (event) => {
          try {
            if (event.pathParameters && event.pathParameters.jobId) {
              const result = await dynamodb.send(new GetItemCommand({
                TableName: process.env.JOBS_TABLE,
                Key: { jobId: { S: event.pathParameters.jobId } }
              }));
              
              return {
                statusCode: 200,
                headers: { 'Access-Control-Allow-Origin': '*' },
                body: JSON.stringify(result.Item ? unmarshall(result.Item) : null)
              };
            } else {
              const result = await dynamodb.send(new ScanCommand({
                TableName: process.env.JOBS_TABLE
              }));
              
              const jobs = result.Items?.map(item => unmarshall(item)) || [];
              
              return {
                statusCode: 200,
                headers: { 'Access-Control-Allow-Origin': '*' },
                body: JSON.stringify(jobs)
              };
            }
          } catch (error) {
            return {
              statusCode: 500,
              headers: { 'Access-Control-Allow-Origin': '*' },
              body: JSON.stringify({ error: error.message })
            };
          }
        };
      `),
      environment: {
        JOBS_TABLE: jobsTable.tableName,
      },
    });

    // Grant permissions
    inputBucket.grantReadWrite(uploadFunction);
    filesTable.grantReadWriteData(uploadFunction);
    
    jobsTable.grantReadWriteData(jobTriggerFunction);
    jobTriggerFunction.addToRolePolicy(new iam.PolicyStatement({
      actions: ['glue:StartJobRun'],
      resources: [`arn:aws:glue:${this.region}:${this.account}:job/${glueJob.name}`],
    }));

    jobsTable.grantReadData(jobsListFunction);

    // API Gateway
    const api = new apigateway.RestApi(this, `EtlApi${suffix}`, {
      restApiName: `etl-pipeline-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['*'],
      },
    });

    const uploadResource = api.root.addResource('upload');
    uploadResource.addMethod('POST', new apigateway.LambdaIntegration(uploadFunction));

    const jobsResource = api.root.addResource('jobs');
    jobsResource.addMethod('GET', new apigateway.LambdaIntegration(jobsListFunction));
    jobsResource.addMethod('POST', new apigateway.LambdaIntegration(jobTriggerFunction));
    
    const jobResource = jobsResource.addResource('{jobId}');
    jobResource.addMethod('GET', new apigateway.LambdaIntegration(jobsListFunction));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL',
    });

    new cdk.CfnOutput(this, 'InputBucketName', {
      value: inputBucket.bucketName,
      description: 'Input S3 Bucket Name',
    });

    new cdk.CfnOutput(this, 'OutputBucketName', {
      value: outputBucket.bucketName,
      description: 'Output S3 Bucket Name',
    });
  }
}
