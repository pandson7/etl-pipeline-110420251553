# Technical Design Document

## Architecture Overview

The ETL pipeline system consists of a React frontend, Node.js backend API, AWS Glue for data processing, S3 for file storage, and DynamoDB for metadata management. The system follows a serverless architecture pattern for scalability and cost optimization.

## System Components

### Frontend Layer
- **Technology**: React.js hosted locally
- **Purpose**: User interface for file uploads, job management, and results viewing
- **Key Features**: File upload component, job status dashboard, results viewer

### Backend API Layer
- **Technology**: Node.js with Express framework
- **Runtime**: AWS Lambda with Node.js runtime
- **Purpose**: REST API for frontend interactions, job orchestration, and metadata management
- **Endpoints**:
  - POST /upload - Handle file uploads
  - POST /jobs - Trigger ETL jobs
  - GET /jobs - List all jobs
  - GET /jobs/{id} - Get job details
  - GET /results/{id} - Access job results

### Data Processing Layer
- **Technology**: AWS Glue
- **Purpose**: ETL job execution, Parquet to JSON transformation
- **Configuration**: Python-based Glue jobs with custom transformation logic

### Storage Layer
- **Input Storage**: S3 bucket for uploaded Parquet files
- **Output Storage**: S3 bucket for transformed JSON files
- **Metadata Storage**: DynamoDB for job metadata and file information

## Data Flow Architecture

```
User Upload → React Frontend → Node.js API → S3 (Parquet) → AWS Glue → S3 (JSON) → DynamoDB (Metadata)
```

## AWS Services Design

### Amazon S3
- **Input Bucket**: `etl-pipeline-input-{account-id}`
  - Stores uploaded Parquet files
  - Versioning enabled for data integrity
- **Output Bucket**: `etl-pipeline-output-{account-id}`
  - Stores transformed JSON files
  - Organized by job ID and timestamp

### AWS Glue
- **Job Configuration**:
  - Job Type: Python Shell
  - Python Version: 3.9
  - Worker Type: Standard
  - Number of Workers: 2
- **Transformation Logic**:
  - Read Parquet files from S3
  - Apply data transformations
  - Convert to JSON format
  - Write output to S3

### DynamoDB Tables
- **Jobs Table**: `etl-jobs`
  - Partition Key: jobId (String)
  - Attributes: status, inputFile, outputFile, createdAt, completedAt, errorMessage
- **Files Table**: `etl-files`
  - Partition Key: fileId (String)
  - Attributes: fileName, fileSize, uploadedAt, s3Location, jobIds

### AWS Lambda Functions
- **File Upload Handler**: Processes file uploads and stores metadata
- **Job Trigger**: Initiates Glue jobs and updates status
- **Status Monitor**: Monitors job progress and updates metadata

## Security Considerations

### IAM Roles and Policies
- **Glue Service Role**: Access to S3 buckets and DynamoDB tables
- **Lambda Execution Role**: Access to S3, Glue, and DynamoDB
- **S3 Bucket Policies**: Restrict access to authorized services only

### Data Protection
- **Encryption**: S3 server-side encryption enabled
- **Access Control**: Least privilege principle for all service interactions
- **Network Security**: VPC endpoints for secure service communication

## Performance Considerations

### Scalability
- **Auto Scaling**: Lambda functions scale automatically based on demand
- **DynamoDB**: On-demand billing mode for variable workloads
- **S3**: Unlimited storage capacity with high availability

### Optimization
- **Glue Job Optimization**: Appropriate worker allocation based on file sizes
- **Caching**: Frontend caching for job status and results
- **Batch Processing**: Support for multiple file processing in single job

## Error Handling and Monitoring

### Error Handling
- **Retry Logic**: Automatic retry for transient failures
- **Dead Letter Queues**: Capture failed job requests
- **Graceful Degradation**: System continues operating with partial failures

### Monitoring
- **CloudWatch Logs**: Centralized logging for all components
- **CloudWatch Metrics**: Custom metrics for job success rates and processing times
- **Alarms**: Automated alerts for system failures and performance issues

## Deployment Architecture

### Infrastructure as Code
- **Technology**: AWS CDK with TypeScript
- **Deployment**: Single CDK stack for all resources
- **Environment**: Development environment with local frontend

### Resource Organization
```
CDK Stack: EtlPipelineStack
├── S3 Buckets (Input/Output)
├── DynamoDB Tables (Jobs/Files)
├── Lambda Functions (API handlers)
├── Glue Jobs (ETL processing)
├── IAM Roles and Policies
└── CloudWatch Log Groups
```

## Data Schema

### DynamoDB Jobs Table Schema
```json
{
  "jobId": "string",
  "status": "string", // PENDING, RUNNING, COMPLETED, FAILED
  "inputFile": "string",
  "outputFile": "string",
  "createdAt": "string",
  "completedAt": "string",
  "errorMessage": "string",
  "recordCount": "number"
}
```

### DynamoDB Files Table Schema
```json
{
  "fileId": "string",
  "fileName": "string",
  "fileSize": "number",
  "uploadedAt": "string",
  "s3Location": "string",
  "jobIds": ["string"]
}
```
