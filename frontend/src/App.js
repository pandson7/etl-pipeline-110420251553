import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'https://9bz3g3fig5.execute-api.us-east-1.amazonaws.com/prod';

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/jobs`);
      setJobs(response.data);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    }
    setLoading(false);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file && file.name.endsWith('.parquet')) {
      setSelectedFile(file);
    } else {
      alert('Please select a .parquet file');
      event.target.value = '';
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    try {
      // Get signed URL
      const uploadResponse = await axios.post(`${API_BASE_URL}/upload`, {
        fileName: selectedFile.name,
        fileSize: selectedFile.size
      });

      const { signedUrl, fileId } = uploadResponse.data;

      // Upload file to S3
      await axios.put(signedUrl, selectedFile, {
        headers: {
          'Content-Type': 'application/octet-stream'
        }
      });

      alert(`File uploaded successfully! File ID: ${fileId}`);
      setSelectedFile(null);
      document.getElementById('fileInput').value = '';
      
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed: ' + error.message);
    }
    setUploading(false);
  };

  const triggerJob = async (fileId) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/jobs`, { fileId });
      alert(`ETL job started! Job ID: ${response.data.jobId}`);
      fetchJobs(); // Refresh jobs list
    } catch (error) {
      console.error('Job trigger error:', error);
      alert('Failed to trigger job: ' + error.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED': return '#4CAF50';
      case 'RUNNING': return '#FF9800';
      case 'FAILED': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>ETL Pipeline Dashboard</h1>
        
        {/* File Upload Section */}
        <div className="upload-section">
          <h2>Upload Parquet File</h2>
          <input
            id="fileInput"
            type="file"
            accept=".parquet"
            onChange={handleFileSelect}
            disabled={uploading}
          />
          <button 
            onClick={handleUpload} 
            disabled={!selectedFile || uploading}
            className="upload-btn"
          >
            {uploading ? 'Uploading...' : 'Upload File'}
          </button>
        </div>

        {/* Jobs Section */}
        <div className="jobs-section">
          <div className="jobs-header">
            <h2>ETL Jobs</h2>
            <button onClick={fetchJobs} disabled={loading} className="refresh-btn">
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
          
          <div className="jobs-list">
            {jobs.length === 0 ? (
              <p>No jobs found</p>
            ) : (
              jobs.map((job) => (
                <div key={job.jobId} className="job-card">
                  <div className="job-header">
                    <span className="job-id">Job: {job.jobId}</span>
                    <span 
                      className="job-status" 
                      style={{ color: getStatusColor(job.status) }}
                    >
                      {job.status}
                    </span>
                  </div>
                  <div className="job-details">
                    <p><strong>File ID:</strong> {job.fileId}</p>
                    <p><strong>Created:</strong> {new Date(job.createdAt).toLocaleString()}</p>
                    {job.completedAt && (
                      <p><strong>Completed:</strong> {new Date(job.completedAt).toLocaleString()}</p>
                    )}
                    {job.recordCount && (
                      <p><strong>Records Processed:</strong> {job.recordCount}</p>
                    )}
                    {job.outputLocation && (
                      <p><strong>Output:</strong> {job.outputLocation}</p>
                    )}
                    {job.errorMessage && (
                      <p className="error"><strong>Error:</strong> {job.errorMessage}</p>
                    )}
                  </div>
                  {job.status === 'UPLOADED' && (
                    <button 
                      onClick={() => triggerJob(job.fileId)}
                      className="trigger-btn"
                    >
                      Start ETL Job
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </header>
    </div>
  );
}

export default App;
