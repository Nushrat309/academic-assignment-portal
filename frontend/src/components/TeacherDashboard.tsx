'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/utils/api';

interface CourseSubject {
  courseSubjectId: string;
  courseId: string;
  courseName: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
}

interface Assignment {
  id: string;
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
  status: string;
  courseSubjectId: string;
  courseName: string;
  subjectName: string;
  createdAt: string;
  submissionsCount: number;
}

interface Submission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  maxMarks: number;
  deadline: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  submittedContent: string;
  submittedAt: string;
  status: string;
  marks: number | null;
  feedback: string | null;
  gradedAt: string | null;
}

export default function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState('assignments');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Mapped entities
  const [myCourseSubjects, setMyCourseSubjects] = useState<CourseSubject[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  // Selection
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');

  // Modals & Forms
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({
    id: '', title: '', description: '', deadline: '', maxMarks: 100, status: 'Draft', courseSubjectId: ''
  });
  const [isEditingAssignment, setIsEditingAssignment] = useState(false);

  const [showGradingModal, setShowGradingModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [gradingForm, setGradingForm] = useState({ marks: 0, feedback: '' });

  useEffect(() => {
    fetchCourseSubjects();
    fetchAssignments();
  }, []);

  useEffect(() => {
    if (selectedAssignmentId) {
      fetchSubmissions(selectedAssignmentId);
    }
  }, [selectedAssignmentId]);

  const fetchCourseSubjects = async () => {
    try {
      const data = await api.get<CourseSubject[]>('/subjects/assignments');
      setMyCourseSubjects(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch course subjects.');
    }
  };

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const data = await api.get<Assignment[]>('/assignments');
      setAssignments(data);
      if (data.length > 0 && !selectedAssignmentId) {
        setSelectedAssignmentId(data[0].id);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch assignments.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissions = async (assignmentId: string) => {
    try {
      const data = await api.get<Submission[]>(`/submissions/assignment/${assignmentId}/list`);
      setSubmissions(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch submissions.');
    }
  };

  const handleFlash = (msg: string, isSuccess = true) => {
    if (isSuccess) {
      setSuccess(msg);
      setTimeout(() => setSuccess(''), 4000);
    } else {
      setError(msg);
      setTimeout(() => setError(''), 4000);
    }
  };

  // --- ASSIGNMENT CRUD HANDLERS ---
  const handleAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Parse local datetime string to ISO
      const deadlineDate = new Date(assignmentForm.deadline).toISOString();

      const payload = {
        title: assignmentForm.title,
        description: assignmentForm.description,
        deadline: deadlineDate,
        maxMarks: Number(assignmentForm.maxMarks),
        status: assignmentForm.status,
        courseSubjectId: assignmentForm.courseSubjectId
      };

      if (isEditingAssignment) {
        await api.put(`/assignments/${assignmentForm.id}`, payload);
        handleFlash('Assignment updated successfully.');
      } else {
        await api.post('/assignments', payload);
        handleFlash('Assignment created successfully.');
      }
      setShowAssignmentModal(false);
      fetchAssignments();
    } catch (err: any) {
      handleFlash(err?.message || 'Failed to save assignment.', false);
    }
  };

  const handleEditAssignment = (a: Assignment) => {
    // Format ISO string to datetime-local compatible format (YYYY-MM-DDTHH:MM)
    const dateStr = a.deadline ? new Date(a.deadline).toISOString().slice(0, 16) : '';
    setAssignmentForm({
      id: a.id,
      title: a.title,
      description: a.description,
      deadline: dateStr,
      maxMarks: a.maxMarks,
      status: a.status,
      courseSubjectId: a.courseSubjectId
    });
    setIsEditingAssignment(true);
    setShowAssignmentModal(true);
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    try {
      await api.delete(`/assignments/${id}`);
      handleFlash('Assignment deleted.');
      if (selectedAssignmentId === id) {
        setSelectedAssignmentId('');
      }
      fetchAssignments();
    } catch (err: any) {
      handleFlash(err?.message || 'Delete assignment failed.', false);
    }
  };

  // --- GRADING HANDLERS ---
  const handleOpenGrading = (sub: Submission) => {
    setSelectedSubmission(sub);
    setGradingForm({
      marks: sub.marks || 0,
      feedback: sub.feedback || ''
    });
    setShowGradingModal(true);
  };

  const handleGradingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;

    try {
      await api.post(`/submissions/${selectedSubmission.id}/grade`, {
        marks: Number(gradingForm.marks),
        feedback: gradingForm.feedback
      });
      handleFlash('Submission graded successfully.');
      setShowGradingModal(false);
      fetchSubmissions(selectedAssignmentId);
    } catch (err: any) {
      handleFlash(err?.message || 'Grading failed.', false);
    }
  };

  return (
    <main className="container" style={{ paddingTop: '30px', paddingBottom: '50px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem' }}>Teacher Hub</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Publish assignments, set deadlines, and grade student submissions.</p>
        </div>
      </div>

      {success && (
        <div style={{
          backgroundColor: 'var(--success-bg)', color: 'var(--success)',
          padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', borderLeft: '4px solid var(--success)', fontWeight: 500
        }}>
          {success}
        </div>
      )}
      {error && (
        <div style={{
          backgroundColor: 'var(--danger-bg)', color: 'var(--danger)',
          padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', borderLeft: '4px solid var(--danger)', fontWeight: 500
        }}>
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="tabs-container">
        <button className={`tab-btn ${activeTab === 'assignments' ? 'active' : ''}`} onClick={() => setActiveTab('assignments')}>
          📚 Assignments
        </button>
        <button className={`tab-btn ${activeTab === 'grading' ? 'active' : ''}`} onClick={() => setActiveTab('grading')}>
          ✍️ Grading Portal
        </button>
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '40px 0' }}>
          <div className="spinner"></div>
        </div>
      )}

      {/* --- TAB 1: ASSIGNMENTS --- */}
      {!loading && activeTab === 'assignments' && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3>My Assignments ({assignments.length})</h3>
            <button className="btn btn-primary" onClick={() => {
              setAssignmentForm({
                id: '',
                title: '',
                description: '',
                deadline: '',
                maxMarks: 100,
                status: 'Draft',
                courseSubjectId: myCourseSubjects.length > 0 ? myCourseSubjects[0].courseSubjectId : ''
              });
              setIsEditingAssignment(false);
              setShowAssignmentModal(true);
            }} disabled={myCourseSubjects.length === 0}>
              + Create Assignment
            </button>
          </div>

          {myCourseSubjects.length === 0 && (
            <div style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
              ⚠️ You have not been assigned to any courses/subjects yet. Please ask an Admin to map your subjects.
            </div>
          )}

          <div className="dashboard-grid">
            {assignments.map(a => (
              <div key={a.id} className="card" style={{ cursor: 'default' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span className="badge badge-teacher">{a.courseName}</span>
                  <span className={`badge badge-${a.status.toLowerCase()}`}>{a.status}</span>
                </div>
                <h4 className="card-title">{a.title}</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '8px' }}>Subject: <b>{a.subjectName}</b></p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flexGrow: 1, marginBottom: '16px' }}>{a.description || 'No description provided.'}</p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  <span>⏳ Deadline: {new Date(a.deadline).toLocaleString()}</span>
                  <span>💯 Max Marks: {a.maxMarks}</span>
                  <span>📥 Submissions: <b>{a.submissionsCount}</b></span>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary" style={{ flexGrow: 1, padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => {
                    setSelectedAssignmentId(a.id);
                    setActiveTab('grading');
                  }}>
                    Review Work
                  </button>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleEditAssignment(a)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleDeleteAssignment(a.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- TAB 2: GRADING --- */}
      {!loading && activeTab === 'grading' && (
        <div className="fade-in">
          <div style={{ marginBottom: '20px' }}>
            <label className="form-label" style={{ fontSize: '1rem', fontWeight: 600 }}>Select Assignment to Grade</label>
            <select className="form-input" style={{ maxWidth: '400px' }} value={selectedAssignmentId} onChange={e => setSelectedAssignmentId(e.target.value)}>
              <option value="">-- Choose Assignment --</option>
              {assignments.map(a => (
                <option key={a.id} value={a.id}>{a.title} ({a.courseName} - {a.subjectName})</option>
              ))}
            </select>
          </div>

          {selectedAssignmentId && (
            <div className="fade-in">
              <h3>Submissions ({submissions.length})</h3>
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Submitted At</th>
                      <th>Status</th>
                      <th>Marks Awarded</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No submissions found for this assignment yet.</td>
                      </tr>
                    ) : (
                      submissions.map(sub => (
                        <tr key={sub.id}>
                          <td style={{ fontWeight: 600 }}>
                            {sub.studentName}
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 400 }}>{sub.studentEmail}</div>
                          </td>
                          <td>{new Date(sub.submittedAt).toLocaleString()}</td>
                          <td>
                            <span className={`badge badge-${sub.status.toLowerCase()}`}>{sub.status}</span>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {sub.status === 'Graded' ? `${sub.marks} / ${sub.maxMarks}` : '--'}
                          </td>
                          <td>
                            <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleOpenGrading(sub)}>
                              {sub.status === 'Graded' ? 'Re-Grade / View' : 'Evaluate'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- MODALS --- */}

      {/* Assignment Add/Edit Modal */}
      {showAssignmentModal && (
        <div className="modal-overlay">
          <div className="modal-content fade-in" style={{ maxWidth: '550px' }}>
            <h3>{isEditingAssignment ? 'Modify Assignment' : 'New Assignment'}</h3>
            <form onSubmit={handleAssignmentSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label">Subject & Course Mapping</label>
                <select className="form-input" required value={assignmentForm.courseSubjectId} onChange={e => setAssignmentForm({ ...assignmentForm, courseSubjectId: e.target.value })} disabled={isEditingAssignment}>
                  <option value="">-- Choose Class --</option>
                  {myCourseSubjects.map(cs => (
                    <option key={cs.courseSubjectId} value={cs.courseSubjectId}>{cs.courseName} - {cs.subjectName} ({cs.subjectCode})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Assignment Title</label>
                <input type="text" className="form-input" required placeholder="e.g. Midterm Homework 1" value={assignmentForm.title} onChange={e => setAssignmentForm({ ...assignmentForm, title: e.target.value })} />
              </div>

              <div className="form-group">
                <label className="form-label">Instruction Details</label>
                <textarea className="form-input" style={{ minHeight: '100px' }} required placeholder="Enter details..." value={assignmentForm.description} onChange={e => setAssignmentForm({ ...assignmentForm, description: e.target.value })}></textarea>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Deadline Date & Time</label>
                  <input type="datetime-local" className="form-input" required value={assignmentForm.deadline} onChange={e => setAssignmentForm({ ...assignmentForm, deadline: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Marks</label>
                  <input type="number" className="form-input" required min={1} value={assignmentForm.maxMarks} onChange={e => setAssignmentForm({ ...assignmentForm, maxMarks: Number(e.target.value) })} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={assignmentForm.status} onChange={e => setAssignmentForm({ ...assignmentForm, status: e.target.value })}>
                  <option value="Draft">Draft (Hidden from students)</option>
                  <option value="Published">Published (Students can see and submit)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignmentModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grading Evaluation Modal */}
      {showGradingModal && selectedSubmission && (
        <div className="modal-overlay">
          <div className="modal-content fade-in" style={{ maxWidth: '600px' }}>
            <h3>Evaluate Student Submission</h3>
            <div style={{ marginTop: '16px', padding: '12px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', fontSize: '0.9rem' }}>
              <p>👤 <b>Student:</b> {selectedSubmission.studentName} ({selectedSubmission.studentEmail})</p>
              <p>📝 <b>Assignment:</b> {selectedSubmission.assignmentTitle}</p>
              <p>⏳ <b>Submitted At:</b> {new Date(selectedSubmission.submittedAt).toLocaleString()}</p>
              <p>⚠️ <b>Late Status:</b> <span className={`badge badge-${selectedSubmission.status.toLowerCase()}`}>{selectedSubmission.status}</span></p>
            </div>

            <div style={{ marginTop: '16px' }}>
              <label className="form-label" style={{ fontWeight: 600 }}>Submitted Response / Content</label>
              <div style={{
                padding: '14px', border: '1px solid var(--border-color)', borderRadius: '8px',
                backgroundColor: 'var(--bg-secondary)', whiteSpace: 'pre-wrap', maxHeight: '180px', overflowY: 'auto', fontSize: '0.95rem'
              }}>
                {selectedSubmission.submittedContent}
              </div>
            </div>

            <form onSubmit={handleGradingSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label">Score / Marks (Max: {selectedSubmission.maxMarks})</label>
                <input type="number" className="form-input" required min={0} max={selectedSubmission.maxMarks} value={gradingForm.marks} onChange={e => setGradingForm({ ...gradingForm, marks: Number(e.target.value) })} />
              </div>

              <div className="form-group">
                <label className="form-label">Feedback & Comments</label>
                <textarea className="form-input" style={{ minHeight: '80px' }} placeholder="Provide guidance..." value={gradingForm.feedback} onChange={e => setGradingForm({ ...gradingForm, feedback: e.target.value })}></textarea>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowGradingModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Assessment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
