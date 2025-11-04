# ETL Pipeline Project

A complete AWS-based ETL pipeline solution that processes Parquet files, transforms them to JSON format, and provides a React frontend for file management and job monitoring.

## 🏗️ Architecture Overview

This project implements a serverless ETL pipeline using AWS services:

- **AWS S3**: Input/output file storage
- **AWS Glue**: ETL job processing with Spark
- **AWS Lambda**: API endpoints and job orchestration
- **Amazon DynamoDB**: Metadata and job status tracking
- **API Gateway**: REST API for frontend integration
- **React.js**: Frontend application for user interaction

## 📁 Project Structure

```
etl-pipeline-110420251553/
├── etl-pipeline/                 # AWS CDK Infrastructure
│   ├── lib/                     # CDK stack definitions
│   ├── bin/                     # CDK app entry point
│   ├── glue-scripts/            # AWS Glue ETL scripts
│   └── test/                    # Infrastructure tests
├── frontend/                    # React application
│   ├── src/                     # React components and logic
│   ├── public/                  # Static assets
│   └── package.json             # Frontend dependencies
├── generated-diagrams/          # Architecture diagrams
├── pricing/                     # Cost analysis
├── specs/                       # Project specifications
└── README.md                    # This file
```

## 🚀 Features

### Backend Capabilities
- ✅ Secure file upload with pre-signed URLs
- ✅ Parquet to JSON transformation using AWS Glue
- ✅ Real-time job status tracking
- ✅ Metadata management in DynamoDB
- ✅ RESTful API with CORS support
- ✅ Comprehensive error handling and logging

### Frontend Features
- ✅ Drag-and-drop file upload interface
- ✅ Job dashboard with real-time updates
- ✅ Results viewer with job details
- ✅ Error handling and user feedback
- ✅ Responsive design

### Processing Capabilities
- ✅ Large file processing (tested with 21.6MB+ files)
- ✅ High-volume data transformation (1M+ records)
- ✅ Efficient JSON serialization
- ✅ Automatic job orchestration

## 🛠️ Prerequisites

- AWS CLI configured with appropriate permissions
- Node.js 18+ and npm
- AWS CDK CLI (`npm install -g aws-cdk`)
- TypeScript (`npm install -g typescript`)

## 📦 Installation & Deployment

### 1. Clone and Setup

```bash
# Navigate to the CDK project
cd etl-pipeline

# Install dependencies
npm install

# Bootstrap CDK (first time only)
cdk bootstrap
```

### 2. Deploy Infrastructure

```bash
# Deploy the AWS infrastructure
cdk deploy

# Note the API Gateway URL from the output
```

### 3. Setup Frontend

```bash
# Navigate to frontend directory
cd ../frontend

# Install dependencies
npm install

# Update API endpoint in src/App.js with your API Gateway URL

# Start development server
npm start
```

## 🔧 Configuration

### Environment Variables

The CDK stack uses the following configuration:
- **Stack Name**: `EtlPipelineStack110420251553`
- **Region**: `us-east-1` (configurable)
- **Resource Suffix**: `110420251553` (for uniqueness)

### API Endpoints

After deployment, your API Gateway will provide these endpoints:

```
POST /upload          # Generate pre-signed URL for file upload
POST /jobs            # Trigger ETL job
GET /jobs             # List all jobs
GET /jobs/{jobId}     # Get specific job details
```

## 📊 Usage

### 1. File Upload
1. Access the React frontend at `http://localhost:3000`
2. Select a Parquet file using the file input
3. Click "Upload File" to store in S3
4. Receive confirmation with file ID

### 2. ETL Job Execution
1. Click "Start ETL Job" for uploaded files
2. Monitor job status in the dashboard
3. View completion details including record count
4. Access output files via S3 location

### 3. Results Access
- JSON output files stored in S3 output bucket
- Metadata available through API endpoints
- Real-time status updates in frontend dashboard

## 🧪 Testing

The project has been tested with real-world data:

- **Input**: `yellow_tripdata_2021-01.parquet` (21.6MB)
- **Records Processed**: 1,369,769 taxi trip records
- **Output**: `test_data.json` (555MB)
- **Processing Time**: ~2 minutes
- **Status**: Successfully completed

### Running Tests

```bash
# CDK infrastructure tests
cd etl-pipeline
npm test

# Frontend tests
cd frontend
npm test
```

## 💰 Cost Analysis

Detailed cost analysis available in `/pricing/etl_pipeline_cost_analysis.md`:

- **Development/Testing**: ~$5-15/month
- **Production (1000 jobs/month)**: ~$50-150/month
- **Enterprise (10,000 jobs/month)**: ~$500-1,500/month

## 🔒 Security

- IAM roles with minimal required permissions
- S3 bucket policies for secure access
- Pre-signed URLs for temporary file access
- CORS configuration for cross-origin requests
- No hardcoded credentials

## 📈 Scalability

- Auto-scaling Lambda functions
- DynamoDB with provisioned capacity and auto-scaling
- Glue jobs with configurable worker allocation
- S3 unlimited storage capacity

## 🐛 Troubleshooting

### Common Issues

1. **CDK Deploy Fails**
   ```bash
   # Ensure AWS credentials are configured
   aws configure list
   
   # Bootstrap CDK if not done
   cdk bootstrap
   ```

2. **Frontend API Errors**
   - Verify API Gateway URL in `frontend/src/App.js`
   - Check CORS configuration in CDK stack

3. **Glue Job Failures**
   - Check CloudWatch logs for detailed error messages
   - Verify S3 permissions and file formats

### Logs and Monitoring

- **CloudWatch Logs**: All Lambda and Glue job logs
- **DynamoDB**: Job status and metadata tracking
- **S3 Access Logs**: File upload/download tracking

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section above
2. Review CloudWatch logs for detailed error messages
3. Consult AWS documentation for service-specific issues

## 🎯 Future Enhancements

- [ ] Support for additional file formats (CSV, Avro)
- [ ] Data validation and quality checks
- [ ] Scheduled job execution
- [ ] Email notifications for job completion
- [ ] Data lineage tracking
- [ ] Performance metrics dashboard

---

**Built with ❤️ using AWS CDK, React, and TypeScript**
