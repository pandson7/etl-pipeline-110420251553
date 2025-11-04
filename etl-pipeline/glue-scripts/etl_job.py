import sys
import boto3
import json
from datetime import datetime
from awsglue.utils import getResolvedOptions
from awsglue.context import GlueContext
from awsglue.job import Job
from pyspark.context import SparkContext

# Get job arguments
args = getResolvedOptions(sys.argv, ['JOB_NAME', 'FILE_ID', 'ETL_JOB_ID', 'INPUT_BUCKET', 'OUTPUT_BUCKET', 'JOBS_TABLE'])

# Initialize Glue context
sc = SparkContext()
glueContext = GlueContext(sc)
spark = glueContext.spark_session
job = Job(glueContext)
job.init(args['JOB_NAME'], args)

# Initialize AWS clients
s3_client = boto3.client('s3')
dynamodb = boto3.resource('dynamodb')

def update_job_status(job_id, status, error_message=None, output_location=None, record_count=None):
    """Update job status in DynamoDB"""
    table = dynamodb.Table(args['JOBS_TABLE'])
    update_expression = "SET #status = :status, updatedAt = :updated_at"
    expression_values = {
        ':status': status,
        ':updated_at': datetime.now().isoformat()
    }
    expression_names = {'#status': 'status'}
    
    if error_message:
        update_expression += ", errorMessage = :error"
        expression_values[':error'] = error_message
    
    if output_location:
        update_expression += ", outputLocation = :output"
        expression_values[':output'] = output_location
        
    if record_count is not None:
        update_expression += ", recordCount = :count"
        expression_values[':count'] = record_count
    
    if status == 'COMPLETED':
        update_expression += ", completedAt = :completed_at"
        expression_values[':completed_at'] = datetime.now().isoformat()
    
    table.update_item(
        Key={'jobId': job_id},
        UpdateExpression=update_expression,
        ExpressionAttributeNames=expression_names,
        ExpressionAttributeValues=expression_values
    )

def get_file_info(file_id):
    """Get file information from DynamoDB"""
    files_table = dynamodb.Table(f"etl-files-110420251553")
    response = files_table.get_item(Key={'fileId': file_id})
    return response.get('Item')

def main():
    job_id = args['ETL_JOB_ID']
    file_id = args['FILE_ID']
    
    try:
        # Get file information
        file_info = get_file_info(file_id)
        if not file_info:
            raise Exception(f"File with ID {file_id} not found")
        
        # Extract S3 location
        s3_location = file_info['s3Location']
        bucket_name = s3_location.split('/')[2]
        object_key = '/'.join(s3_location.split('/')[3:])
        
        print(f"Processing file: {s3_location}")
        
        # Read Parquet file using Spark
        input_path = f"s3a://{bucket_name}/{object_key}"
        df = spark.read.parquet(input_path)
        record_count = df.count()
        
        print(f"Read {record_count} records from Parquet file")
        
        # Convert to JSON and collect data
        json_data = df.toJSON().collect()
        
        # Create output file name
        output_key = f"processed/{job_id}/{file_info['fileName'].replace('.parquet', '.json')}"
        output_location = f"s3://{args['OUTPUT_BUCKET']}/{output_key}"
        
        # Convert to single JSON array
        json_array = "[" + ",".join(json_data) + "]"
        
        # Upload JSON to S3
        s3_client.put_object(
            Bucket=args['OUTPUT_BUCKET'],
            Key=output_key,
            Body=json_array,
            ContentType='application/json'
        )
        
        print(f"Successfully processed and uploaded to: {output_location}")
        
        # Update job status to completed
        update_job_status(job_id, 'COMPLETED', output_location=output_location, record_count=record_count)
        
    except Exception as e:
        error_message = str(e)
        print(f"Error processing job {job_id}: {error_message}")
        update_job_status(job_id, 'FAILED', error_message=error_message)
        raise
    finally:
        job.commit()

if __name__ == "__main__":
    main()
