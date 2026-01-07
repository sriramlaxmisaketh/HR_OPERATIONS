import { useState, useEffect } from 'react';
import { testingAPI } from '../services/api';
import './TestingDashboard.css';

const TestingDashboard = () => {
    const [activeSection, setActiveSection] = useState('A'); // 'A' or 'B'
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [previewData, setPreviewData] = useState(null);
    const [academicYear, setAcademicYear] = useState(() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        return month >= 5 ? `${year}-${(year + 1).toString().slice(-2)}` : `${year - 1}-${year.toString().slice(-2)}`;
    });

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    // Generate year options
    const generateYearOptions = () => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let i = currentYear - 5; i <= currentYear + 1; i++) {
            years.push(`${i}-${(i + 1).toString().slice(-2)}`);
        }
        return years;
    };

    // Download Excel template as CSV (section-aware)
    const downloadTemplate = () => {
        let headers = [];
        let sampleData = [];

        if (activeSection === '3') {
            headers = ['Employee ID', 'Academic Year', 'Course Name', 'Course Year', 'Branch', 'Semester', 'Section', 'Subject Code', 'Subject Name', 'Scheduled Classes', 'Classes Held'];
            sampleData = [
                ['EMP001', academicYear, 'B.TECH', 'I', 'CSE', 'I', 'A', 'CS301', 'DATA STRUCTURES', '40', '38'],
                ['EMP002', academicYear, 'M.TECH', 'II', 'ECE', 'II', 'B', 'CS402', 'ALGORITHMS', '30', '28'],
                ['EMP003', academicYear, 'B.TECH', 'III', 'IT', 'I', 'C', 'CS503', 'DATABASE', '40', '40'],
            ];
        } else if (activeSection === 'B') {
            headers = ['Employee ID', 'Year', 'Semester', 'Activity', 'Criteria', 'Credit Points', 'Doc Index'];
            sampleData = [
                ['EMP001', academicYear, '1', 'Lab Coordinator', 'Managed department labs', '2.5', 'B1'],
                ['EMP002', academicYear, '1', 'Class Advisor', 'Mentored 60 students', '3', 'B2'],
                ['EMP003', academicYear, '2', 'Time Table Incharge', 'Managed schedules', '2', 'B3'],
            ];
        } else { // Section A
            headers = ['Employee ID', 'Year', 'Semester', 'Activity', 'Criteria', 'Credit Points', 'Doc Index'];
            sampleData = [
                ['EMP001', academicYear, '1', 'Exam Coordinator', 'Managed 500+ students', '2.5', 'A1'],
                ['EMP002', academicYear, '1', 'Placement Cell', 'Organized campus drives', '3', 'A2'],
                ['EMP003', academicYear, '2', 'Sports Committee', 'Organized annual meet', '2', 'A3'],
            ];
        }

        // Create CSV content
        const csvContent = [
            headers.join(','),
            ...sampleData.map(row => row.join(','))
        ].join('\n');

        // Create and download the file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `section_${activeSection}_template_${academicYear}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setSuccess(`Section ${activeSection} template downloaded!`);
        setTimeout(() => setSuccess(''), 3000);
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            const validTypes = [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/vnd.ms-excel',
                'text/csv'
            ];
            if (!validTypes.includes(selectedFile.type) &&
                !selectedFile.name.endsWith('.xlsx') &&
                !selectedFile.name.endsWith('.xls') &&
                !selectedFile.name.endsWith('.csv')) {
                setError('Please upload a valid Excel file (.xlsx, .xls) or CSV file');
                return;
            }
            setFile(selectedFile);
            setError('');
            setPreviewData(null);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file first');
            return;
        }

        try {
            setLoading(true);
            setError('');
            setSuccess('');

            const response = await testingAPI.upload(file, activeSection);

            if (response.data.success) {
                setPreviewData(response.data);
                setSuccess(`Parsed ${response.data.totalRows} rows. ${response.data.validRows} valid, ${response.data.invalidRows} invalid.`);
            }
        } catch (err) {
            console.error('Upload error:', err);
            setError(err.response?.data?.message || 'Failed to parse Excel file');
        } finally {
            setLoading(false);
        }
    };

    const handleConfirm = async () => {
        if (!previewData || previewData.validRows === 0) {
            setError('No valid data to save');
            return;
        }

        try {
            setLoading(true);
            setError('');

            const response = await testingAPI.confirm(previewData.data, academicYear, activeSection);

            if (response.data.success) {
                // Build detailed message
                let message = response.data.message;

                // Show details of failures if any
                if (response.data.results?.details) {
                    const failedDetails = response.data.results.details.filter(d => d.status === 'failed');
                    if (failedDetails.length > 0) {
                        message += '\n\nFailed entries:\n' + failedDetails.map(d =>
                            `• User ${d.userId}: ${d.error || 'Unknown error'}`
                        ).join('\n');
                    }
                }

                setSuccess(message);
                setPreviewData(null);
                setFile(null);
                // Reset file input
                const fileInput = document.getElementById('excel-file-input');
                if (fileInput) fileInput.value = '';
            }
        } catch (err) {
            console.error('Confirm error:', err);
            setError(err.response?.data?.message || 'Failed to save data');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    };

    return (
        <div className="testing-dashboard">
            {/* Header */}
            <header className="testing-header">
                <div className="header-brand">
                    <img src="/logo.png" alt="Logo" className="header-logo" />
                    <div className="brand-text">
                        <h1>Testing Dashboard</h1>
                        <p>Appraisal Data Upload</p>
                    </div>
                </div>
                <div className="header-actions">
                    <span className="user-info">👤 {user.username || 'Testing'}</span>
                    <button className="btn-logout" onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </header>

            {/* Section Navigation Tabs */}
            <nav className="section-nav">
                <button
                    className={`section-tab ${activeSection === 'A' ? 'active' : ''}`}
                    onClick={() => { setActiveSection('A'); setPreviewData(null); setFile(null); setError(''); setSuccess(''); }}
                >
                    📊 Section A - Institute Level
                </button>
                <button
                    className={`section-tab ${activeSection === 'B' ? 'active' : ''}`}
                    onClick={() => { setActiveSection('B'); setPreviewData(null); setFile(null); setError(''); setSuccess(''); }}
                >
                    🏢 Section B - Department Level
                </button>
                <button
                    className={`section-tab ${activeSection === '3' ? 'active' : ''}`}
                    onClick={() => { setActiveSection('3'); setPreviewData(null); setFile(null); setError(''); setSuccess(''); }}
                >
                    📚 Section 3 - Teaching Process
                </button>
            </nav>

            <main className="testing-main">
                {/* Instructions Card - Excel Format */}
                <section className="format-instructions">
                    <div className="instructions-header">
                        <span className="instructions-icon">📋</span>
                        <h2>Excel File Format Requirements for Section {activeSection}</h2>
                    </div>

                    <div className="instructions-content">
                        <div className="format-note">
                            <span className="note-icon">⚠️</span>
                            <p><strong>Important:</strong> Your Excel file must have a header row with exactly these column names (case-insensitive):</p>
                        </div>

                        {/* Rendering dynamic table instructions based on active section */}
                        {activeSection === '3' ? (
                            <div className="columns-table-wrapper">
                                <table className="columns-table">
                                    <thead>
                                        <tr>
                                            <th>Column #</th>
                                            <th>Header Name</th>
                                            <th>Example</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr><td>1</td><td><code>Employee ID</code></td><td>EMP001</td></tr>
                                        <tr><td>2</td><td><code>Academic Year</code></td><td>2024-25</td></tr>
                                        <tr><td>3</td><td><code>Course Name</code></td><td>B.TECH</td></tr>
                                        <tr><td>4</td><td><code>Course Year</code></td><td>I</td></tr>
                                        <tr><td>5</td><td><code>Branch</code></td><td>CSE</td></tr>
                                        <tr><td>6</td><td><code>Semester</code></td><td>I</td></tr>
                                        <tr><td>7</td><td><code>Section</code></td><td>A</td></tr>
                                        <tr><td>8</td><td><code>Subject Code</code></td><td>CS301</td></tr>
                                        <tr><td>9</td><td><code>Subject Name</code></td><td>DATA STRUCTURES</td></tr>
                                        <tr><td>10</td><td><code>Scheduled Classes</code></td><td>40</td></tr>
                                        <tr><td>11</td><td><code>Classes Held</code></td><td>38</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="columns-table-wrapper">
                                <table className="columns-table">
                                    <thead>
                                        <tr>
                                            <th>Column #</th>
                                            <th>Header Name</th>
                                            <th>Example</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr><td>1</td><td><code>Employee ID</code></td><td>EMP001</td></tr>
                                        <tr><td>2</td><td><code>Year</code></td><td>2024-25</td></tr>
                                        <tr><td>3</td><td><code>Semester</code></td><td>1</td></tr>
                                        <tr><td>4</td><td><code>Activity</code></td><td>Exam Coordinator</td></tr>
                                        <tr><td>5</td><td><code>Criteria</code></td><td>Managed 500+</td></tr>
                                        <tr><td>6</td><td><code>Credit Points</code></td><td>2.5</td></tr>
                                        <tr><td>7</td><td><code>Doc Index</code></td><td>A1</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="sample-preview">
                            <div className="sample-preview-header">
                                <h4>📄 Sample Excel Structure:</h4>
                                <button className="btn-download-template" onClick={downloadTemplate}>
                                    ⬇️ Download Template
                                </button>
                            </div>
                            <div className="sample-table-wrapper">
                                <table className="sample-table">
                                    <thead>
                                        {activeSection === '3' ? (
                                            <tr>
                                                <th>Employee ID</th><th>Year</th><th>Course</th><th>Yr</th><th>Branch</th><th>Sem</th><th>Sec</th><th>Subject Code</th><th>Subject Name</th><th>Sched.</th><th>Held</th>
                                            </tr>
                                        ) : (
                                            <tr>
                                                <th>Employee ID</th><th>Year</th><th>Semester</th><th>Activity</th><th>Criteria</th><th>Credit Points</th><th>Doc Index</th>
                                            </tr>
                                        )}
                                    </thead>
                                    <tbody>
                                        {activeSection === '3' ? (
                                            <tr>
                                                <td>EMP001</td><td>2024-25</td><td>B.TECH</td><td>I</td><td>CSE</td><td>I</td><td>A</td><td>CS301</td><td>DATA STRUCTURES</td><td>40</td><td>38</td>
                                            </tr>
                                        ) : (
                                            <tr>
                                                <td>EMP001</td><td>2024-25</td><td>1</td><td>Example Activity</td><td>Example Criteria</td><td>2.5</td><td>A1</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Upload Section */}
                <section className="upload-section">
                    <div className="upload-header">
                        <h2>📤 Upload Appraisal Data for {activeSection === '3' ? 'Section 3' : `Section ${activeSection}`}</h2>
                    </div>

                    <div className="upload-form">
                        <div className="form-row">
                            <div className="form-group">
                                <label>Academic Year</label>
                                <select
                                    value={academicYear}
                                    onChange={(e) => setAcademicYear(e.target.value)}
                                    className="year-select"
                                >
                                    {generateYearOptions().map(year => (
                                        <option key={year} value={year}>{year}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group file-group">
                                <label>Excel File</label>
                                <div className="file-input-wrapper">
                                    <input
                                        type="file"
                                        id="excel-file-input"
                                        accept=".xlsx,.xls,.csv"
                                        onChange={handleFileChange}
                                        className="file-input"
                                    />
                                    <label htmlFor="excel-file-input" className="file-label">
                                        {file ? file.name : 'Choose Excel file...'}
                                    </label>
                                </div>
                            </div>

                            <button
                                className="btn-upload"
                                onClick={handleUpload}
                                disabled={!file || loading}
                            >
                                {loading ? '⏳ Parsing...' : '📊 Parse & Preview'}
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    {error && <div className="message error">⚠️ {error}</div>}
                    {success && <div className="message success">✅ {success}</div>}
                </section>

                {/* Preview Table */}
                {previewData && (
                    <section className="preview-section">
                        <div className="preview-header">
                            <h2>👁️ Preview Data</h2>
                            <div className="preview-stats">
                                <span className="stat valid">✓ {previewData.validRows} Valid</span>
                                <span className="stat invalid">✗ {previewData.invalidRows} Invalid</span>
                                <span className="stat total">Total: {previewData.totalRows}</span>
                            </div>
                        </div>

                        <div className="preview-table-wrapper">
                            <table className="preview-table">
                                <thead>
                                    {activeSection === '3' ? (
                                        <tr>
                                            <th>#</th><th>Status</th><th>Employee ID</th><th>Name</th><th>Year</th><th>Course</th><th>Yr</th><th>Branch</th><th>Sem</th><th>Sec</th>
                                            <th>Subject</th><th>Sched.</th><th>Held</th><th>Pts</th>
                                        </tr>
                                    ) : (
                                        <tr>
                                            <th>#</th><th>Status</th><th>Employee ID</th><th>Employee Name</th><th>Year</th><th>Sem</th>
                                            <th>Activity</th><th>Criteria</th><th>Points</th><th>Doc Index</th>
                                        </tr>
                                    )}
                                </thead>
                                <tbody>
                                    {previewData.data.map((row, index) => (
                                        <tr key={index} className={row.status === 'valid' ? 'row-valid' : 'row-invalid'}>
                                            <td>{row.rowNumber}</td>
                                            <td>
                                                <span className={`status-badge ${row.status}`}>
                                                    {row.status === 'valid' ? '✓' : '✗'}
                                                </span>
                                            </td>
                                            <td className={row.fieldErrors?.empId ? 'cell-error' : ''} title={row.fieldErrors?.empId || ''}>
                                                {row.empId || <span className="empty-value">—</span>}
                                            </td>
                                            <td>{row.employeeName}</td>

                                            {activeSection === '3' ? (
                                                <>
                                                    <td className={row.fieldErrors?.academicYear ? 'cell-error' : ''} title={row.fieldErrors?.academicYear || ''}>
                                                        {row.academicYear || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.courseName ? 'cell-error' : ''} title={row.fieldErrors?.courseName || ''}>
                                                        {row.courseName || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.courseYear ? 'cell-error' : ''} title={row.fieldErrors?.courseYear || ''}>
                                                        {row.courseYear || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.branch ? 'cell-error' : ''} title={row.fieldErrors?.branch || ''}>
                                                        {row.branch || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.semester ? 'cell-error' : ''} title={row.fieldErrors?.semester || ''}>
                                                        {row.semester || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.section ? 'cell-error' : ''} title={row.fieldErrors?.section || ''}>
                                                        {row.section || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.subjectCode ? 'cell-error' : ''} title={row.fieldErrors?.subjectCode || ''}>
                                                        {row.subjectCode}<br /><small>{row.subjectName}</small>
                                                    </td>
                                                    <td className={row.fieldErrors?.scheduledClasses ? 'cell-error' : ''} title={row.fieldErrors?.scheduledClasses || ''}>
                                                        {row.scheduledClasses}
                                                    </td>
                                                    <td className={row.fieldErrors?.classesHeld ? 'cell-error' : ''} title={row.fieldErrors?.classesHeld || ''}>
                                                        {row.classesHeld}
                                                    </td>
                                                    <td className={row.fieldErrors?.creditPoints ? 'cell-error' : ''} title={row.fieldErrors?.creditPoints || ''}>
                                                        {row.creditPointsFaculty}
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    <td className={row.fieldErrors?.activity ? 'cell-error' : ''} title={row.fieldErrors?.activity || ''}>
                                                        {row.activity || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.criteria ? 'cell-error' : ''} title={row.fieldErrors?.criteria || ''}>
                                                        {row.criteria || <span className="empty-value">—</span>}
                                                    </td>
                                                    <td className={row.fieldErrors?.creditPoints ? 'cell-error' : ''} title={row.fieldErrors?.creditPoints || ''}>
                                                        {row.creditPointsFaculty}
                                                    </td>
                                                    <td className={row.fieldErrors?.docIndex ? 'cell-error' : ''} title={row.fieldErrors?.docIndex || ''}>
                                                        {row.supportingDocIndex || <span className="empty-value">—</span>}
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Errors List */}
                        {previewData.errors && previewData.errors.length > 0 && (
                            <div className="errors-list">
                                <h4>⚠️ Errors Found:</h4>
                                <ul>
                                    {previewData.errors.map((err, i) => (
                                        <li key={i}>Row {err.row}: {err.message} {err.empId ? `(${err.empId})` : ''}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Confirm Button */}
                        <div className="confirm-actions">
                            <button
                                className="btn-cancel"
                                onClick={() => { setPreviewData(null); setFile(null); }}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn-confirm"
                                onClick={handleConfirm}
                                disabled={loading || previewData.validRows === 0}
                            >
                                {loading ? '⏳ Saving...' : `✓ Confirm & Save ${previewData.validRows} Entries`}
                            </button>
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
};

export default TestingDashboard;
