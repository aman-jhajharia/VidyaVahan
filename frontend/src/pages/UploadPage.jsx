/**
 * VidyaVahan — CSV Upload Page
 * Drag-and-drop CSV upload with progress and results display
 */
import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { uploadAPI } from '../services/api';
import { HiOutlineCloudUpload, HiOutlineDocumentText, HiOutlineCheckCircle, HiOutlineXCircle } from 'react-icons/hi';

const UploadPage = () => {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploading(true);
    setResult(null);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await uploadAPI.uploadCSV(formData);
      setResult(res.data.data);
      loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
    disabled: uploading,
  });

  const loadHistory = async () => {
    try {
      const res = await uploadAPI.getHistory(1, 10);
      setHistory(res.data.data || []);
      setHistoryLoaded(true);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  if (!historyLoaded) loadHistory();

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
          <span className="gradient-text">Upload CSV Data</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          Upload school performance data via CSV. Files are processed using <strong style={{ color: 'var(--primary-light)' }}>Node.js streaming</strong> for memory efficiency.
        </p>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        style={{
          border: `2px dashed ${isDragActive ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: '16px',
          padding: '3rem 2rem',
          textAlign: 'center',
          cursor: uploading ? 'not-allowed' : 'pointer',
          background: isDragActive ? 'rgba(99, 102, 241, 0.05)' : 'var(--bg-secondary)',
          transition: 'all 0.3s ease',
          marginBottom: '1.5rem',
        }}
      >
        <input {...getInputProps()} />
        <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: 0.6 }}>
          {uploading ? '⏳' : <HiOutlineCloudUpload />}
        </div>
        {uploading ? (
          <p style={{ color: 'var(--primary-light)', fontWeight: 600 }}>Processing CSV with streaming pipeline...</p>
        ) : isDragActive ? (
          <p style={{ color: 'var(--primary-light)', fontWeight: 600 }}>Drop the CSV file here</p>
        ) : (
          <>
            <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Drag & drop a CSV file here</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>or click to browse (max 50MB)</p>
          </>
        )}
      </div>

      {/* Processing info */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.5rem' }}>
        <h4 style={{ fontSize: '0.8125rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--accent)' }}>
          🔄 How Streaming Works
        </h4>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          Your CSV is processed using <code style={{ color: 'var(--primary-light)', background: 'var(--bg-primary)', padding: '0.1rem 0.3rem', borderRadius: '4px' }}>fs.createReadStream()</code> → 
          <code style={{ color: 'var(--primary-light)', background: 'var(--bg-primary)', padding: '0.1rem 0.3rem', borderRadius: '4px' }}> fast-csv.parse()</code> pipeline. 
          Rows are validated one-by-one and batch-inserted (500 at a time) using <code style={{ color: 'var(--primary-light)', background: 'var(--bg-primary)', padding: '0.1rem 0.3rem', borderRadius: '4px' }}>insertMany(&#123; ordered: false &#125;)</code>. 
          Memory usage stays constant (~5MB) regardless of file size.
        </p>
      </div>

      {/* Upload Result */}
      {result && (
        <div className="glass-card fade-in" style={{ marginBottom: '1.5rem', borderColor: 'var(--success)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <HiOutlineCheckCircle size={20} style={{ color: 'var(--success)' }} />
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--success)' }}>Upload Successful</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>File</p>
              <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{result.fileName}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Size</p>
              <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{result.fileSize}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Rows</p>
              <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{result.totalRows}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Inserted</p>
              <p style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--success)' }}>{result.inserted}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Failed</p>
              <p style={{ fontWeight: 600, fontSize: '0.875rem', color: result.failed > 0 ? 'var(--error)' : 'var(--text-primary)' }}>{result.failed}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Processing Time</p>
              <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{result.processingTimeMs}ms</p>
            </div>
          </div>
          {result.errors?.length > 0 && (
            <div style={{ marginTop: '1rem', maxHeight: '200px', overflowY: 'auto' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--warning)', marginBottom: '0.5rem' }}>Errors:</p>
              {result.errors.map((e, i) => (
                <p key={i} style={{ fontSize: '0.7rem', color: 'var(--text-muted)', padding: '0.25rem 0', borderBottom: '1px solid var(--border)' }}>
                  {typeof e === 'string' ? e : e.message || JSON.stringify(e)}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Upload Error */}
      {error && (
        <div className="glass-card fade-in" style={{ marginBottom: '1.5rem', borderColor: 'var(--error)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HiOutlineXCircle size={20} style={{ color: 'var(--error)' }} />
            <p style={{ color: 'var(--error)', fontWeight: 600 }}>{error}</p>
          </div>
        </div>
      )}

      {/* Upload History */}
      <div className="glass-card">
        <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '1rem' }}>
          <HiOutlineDocumentText style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} />
          Upload History
        </h3>
        {history.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No uploads yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
              <thead>
                <tr>
                  {['File', 'Status', 'Rows', 'Inserted', 'Failed', 'Time', 'Date'].map((h) => (
                    <th key={h} style={{ textAlign: 'left', padding: '0.75rem 0.5rem', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.originalName}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span style={{
                        padding: '0.2rem 0.5rem', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 600,
                        background: h.status === 'completed' ? 'rgba(16,185,129,0.1)' : h.status === 'failed' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                        color: h.status === 'completed' ? 'var(--success)' : h.status === 'failed' ? 'var(--error)' : 'var(--warning)',
                      }}>
                        {h.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{h.totalRows}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--success)' }}>{h.insertedRows}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: h.failedRows > 0 ? 'var(--error)' : 'inherit' }}>{h.failedRows}</td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{h.processingTimeMs}ms</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)' }}>{new Date(h.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadPage;
