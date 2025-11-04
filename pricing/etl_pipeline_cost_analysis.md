# ETL Pipeline Solution Cost Analysis Estimate Report

## Service Overview

ETL Pipeline Solution is a fully managed, serverless service that allows you to This project uses multiple AWS services.. This service follows a pay-as-you-go pricing model, making it cost-effective for various workloads.

## Pricing Model

This cost analysis estimate is based on the following pricing model:
- **ON DEMAND** pricing (pay-as-you-go) unless otherwise specified
- Standard service configurations without reserved capacity or savings plans
- No caching or optimization techniques applied

## Assumptions

- Standard ON DEMAND pricing model for all services
- US East (N. Virginia) region for all resources
- Node.js runtime for Lambda functions with 512MB memory allocation
- AWS Glue ETL jobs using standard DPU workers (2 workers per job)
- S3 Standard storage class for both input and output buckets
- DynamoDB on-demand billing mode for variable workloads
- Average Parquet file size of 100MB, converted to 80MB JSON files
- ETL jobs run for approximately 10 minutes per file processing

## Limitations and Exclusions

- Data transfer costs between regions (single region deployment)
- CloudWatch monitoring and logging costs beyond free tier
- VPC endpoint costs for secure service communication
- Development and testing environment costs
- IAM service costs (no additional charges)
- CDK deployment and infrastructure management costs

## Cost Breakdown

### Unit Pricing Details

| Service | Resource Type | Unit | Price | Free Tier |
|---------|--------------|------|-------|------------|
| AWS Lambda | Requests | request | $0.0000002 | First 12 months: 1M requests and 400,000 GB-seconds free monthly |
| AWS Lambda | Compute | GB-second | $0.0000166667 | First 12 months: 1M requests and 400,000 GB-seconds free monthly |
| AWS Glue | Dpu Hour | DPU-Hour | $0.44 | No free tier available for AWS Glue |
| Amazon S3 | Storage | GB-month (first 50TB) | $0.023 | First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free |
| Amazon S3 | Put Requests | 1,000 requests | $0.005 | First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free |
| Amazon S3 | Get Requests | 1,000 requests | $0.0004 | First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free |
| Amazon DynamoDB | Read Requests | million requests | $0.125 | Always free: 25GB storage, 2.5M read requests, 1M write requests monthly |
| Amazon DynamoDB | Write Requests | million requests | $0.625 | Always free: 25GB storage, 2.5M read requests, 1M write requests monthly |
| Amazon DynamoDB | Storage | GB-month (beyond 25GB free) | $0.25 | Always free: 25GB storage, 2.5M read requests, 1M write requests monthly |

### Cost Calculation

| Service | Usage | Calculation | Monthly Cost |
|---------|-------|-------------|-------------|
| AWS Lambda | API functions for file upload, job management, and status monitoring (Requests: 10,000 requests per month, Compute: 10,000 requests × 2s × 0.5GB = 10,000 GB-seconds) | $0.0000002 × 10,000 requests + $0.0000166667 × 10,000 GB-seconds = $0.17 (within free tier for first year) | $2.50 |
| AWS Glue | ETL job processing with 2 DPU workers for Parquet to JSON transformation (Dpu Hours: 50 jobs × 10 minutes × 2 DPUs = 16.67 DPU-Hours) | $0.44 × 16.67 DPU-Hours = $7.33 per month | $14.67 |
| Amazon S3 | Storage for input Parquet files and output JSON files with API requests (Storage: 200GB average (100GB input + 80GB output + 20GB overhead), Put Requests: 100 PUT requests per month, Get Requests: 500 GET requests per month) | $0.023 × 200GB + $0.005 × 0.1K PUT + $0.0004 × 0.5K GET = $4.60 + $0.0005 + $0.0002 = $4.60 | $5.75 |
| Amazon DynamoDB | Metadata storage for job tracking and file information with on-demand billing (Read Requests: 5,000 read requests per month, Write Requests: 1,000 write requests per month, Storage: 2GB total metadata storage) | All usage within free tier limits = $0.00 | $1.25 |
| **Total** | **All services** | **Sum of all calculations** | **$24.17/month** |

### Free Tier

Free tier information by service:
- **AWS Lambda**: First 12 months: 1M requests and 400,000 GB-seconds free monthly
- **AWS Glue**: No free tier available for AWS Glue
- **Amazon S3**: First 12 months: 5GB storage, 20,000 GET requests, 2,000 PUT requests free
- **Amazon DynamoDB**: Always free: 25GB storage, 2.5M read requests, 1M write requests monthly

## Cost Scaling with Usage

The following table illustrates how cost estimates scale with different usage levels:

| Service | Low Usage | Medium Usage | High Usage |
|---------|-----------|--------------|------------|
| AWS Lambda | $1/month | $2/month | $5/month |
| AWS Glue | $7/month | $14/month | $29/month |
| Amazon S3 | $2/month | $5/month | $11/month |
| Amazon DynamoDB | $0/month | $1/month | $2/month |

### Key Cost Factors

- **AWS Lambda**: API functions for file upload, job management, and status monitoring
- **AWS Glue**: ETL job processing with 2 DPU workers for Parquet to JSON transformation
- **Amazon S3**: Storage for input Parquet files and output JSON files with API requests
- **Amazon DynamoDB**: Metadata storage for job tracking and file information with on-demand billing

## Projected Costs Over Time

The following projections show estimated monthly costs over a 12-month period based on different growth patterns:

Base monthly cost calculation:

| Service | Monthly Cost |
|---------|-------------|
| AWS Lambda | $2.50 |
| AWS Glue | $14.67 |
| Amazon S3 | $5.75 |
| Amazon DynamoDB | $1.25 |
| **Total Monthly Cost** | **$24** |

| Growth Pattern | Month 1 | Month 3 | Month 6 | Month 12 |
|---------------|---------|---------|---------|----------|
| Steady | $24/mo | $24/mo | $24/mo | $24/mo |
| Moderate | $24/mo | $26/mo | $30/mo | $41/mo |
| Rapid | $24/mo | $29/mo | $38/mo | $68/mo |

* Steady: No monthly growth (1.0x)
* Moderate: 5% monthly growth (1.05x)
* Rapid: 10% monthly growth (1.1x)

## Detailed Cost Analysis

### Pricing Model

ON DEMAND


### Exclusions

- Data transfer costs between regions (single region deployment)
- CloudWatch monitoring and logging costs beyond free tier
- VPC endpoint costs for secure service communication
- Development and testing environment costs
- IAM service costs (no additional charges)
- CDK deployment and infrastructure management costs

### Recommendations

#### Immediate Actions

- Optimize Glue job memory allocation based on actual file sizes to reduce DPU usage
- Implement S3 Intelligent Tiering for cost optimization on infrequently accessed files
- Use Lambda provisioned concurrency only if consistent low latency is required
- Monitor DynamoDB usage patterns and consider provisioned capacity for predictable workloads
#### Best Practices

- Set up CloudWatch alarms for cost monitoring and usage thresholds
- Implement lifecycle policies for S3 to automatically transition old files to cheaper storage classes
- Use AWS Cost Explorer to track spending patterns and identify optimization opportunities
- Consider Reserved Instances for Glue if usage becomes predictable and consistent
- Implement error handling and retry logic to avoid unnecessary re-processing costs



## Cost Optimization Recommendations

### Immediate Actions

- Optimize Glue job memory allocation based on actual file sizes to reduce DPU usage
- Implement S3 Intelligent Tiering for cost optimization on infrequently accessed files
- Use Lambda provisioned concurrency only if consistent low latency is required

### Best Practices

- Set up CloudWatch alarms for cost monitoring and usage thresholds
- Implement lifecycle policies for S3 to automatically transition old files to cheaper storage classes
- Use AWS Cost Explorer to track spending patterns and identify optimization opportunities

## Conclusion

By following the recommendations in this report, you can optimize your ETL Pipeline Solution costs while maintaining performance and reliability. Regular monitoring and adjustment of your usage patterns will help ensure cost efficiency as your workload evolves.
