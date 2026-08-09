'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/utils/api';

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
  teacherName: string;
  createdAt: string;
}

interface Submission {
  id: string;
  assignmentId: string;
  assignmentTitle: string;
  maxMarks: number;
  deadline: string;
  submittedContent: string;
  submittedAt: string;
  status: string;
  marks: number | null;
  feedback: string | null;
  gradedAt: string | null;
  updatedAt: string | null;
}

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('todo');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Submission[]>([]);

  // Modals & Submission Forms
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submittedContent, setSubmittedContent] = useState('');
  const [isEditingSubmission, setIsEditingSubmission] = useState(false);
  const [editingSubmissionId, setEditingSubmissionId] = useState('');

  useEffect(() => {
    fetchAssignments();
    fetchMySubmissions();
  }, []);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const data = await api.get<Assignment[]>('/assignments');
      setAssignments(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch assignments.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMySubmissions = async () => {
    try {
      const data = await api.get<Submission[]>('/submissions/my');
      setMySubmissions(data);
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

  const handleOpenSubmit = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    
    // Check if they already have a submission
    const existing = mySubmissions.find(s => s.assignmentId === assignment.id);
    if (existing) {
      // If graded, prevent edit
      if (existing.status === 'Graded') {
        handleFlash('This assignment has already been graded and cannot be modified.', false);
        return;
      }
      // If deadline passed, prevent edit
      if (new Date() > new Date(assignment.deadline)) {
        handleFlash('The deadline has passed. You cannot modify your submission.', false);
        return;
      }

      setSubmittedContent(existing.submittedContent);
      setIsEditingSubmission(true);
      setEditingSubmissionId(existing.id);
    } else {
      setSubmittedContent('');
      setIsEditingSubmission(false);
      setEditingSubmissionId('');
    }
    setShowSubmitModal(true);
  };

  const handleSubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;

    try {
      if (isEditingSubmission) {
        await api.put(`/submissions/${editingSubmissionId}`, { submittedContent });
        handleFlash('Submission updated successfully.');
      } else {
        await api.post(`/submissions/assignment/${selectedAssignment.id}`, { submittedContent });
        handleFlash('Assignment submitted successfully.');
      }
      setShowSubmitModal(false);
      fetchAssignments();
      fetchMySubmissions();
    } catch (err: any) {
      handleFlash(err?.message || 'Submission failed.', false);
    }
  };

  const getSubmissionStatus = (assignmentId: string) => {
    const sub = mySubmissions.find(s => s.assignmentId === assignmentId);
    if (!sub) return <span className="badge" style={{ backgroundColor: '#f1f5f9', color: '#64748b' }}>Pending</span>;

    switch (sub.status) {
      case 'Graded': return <span className="badge badge-graded">Graded ({sub.marks}/{sub.maxMarks})</span>;
      case 'Late': return <span className="badge badge-late">Late Submission</span>;
      case 'Submitted': return <span className="badge badge-submitted">Submitted</span>;
      default: return <span className="badge">{sub.status}</span>;
    }
  };

  return (
    <main className="container" style={{ paddingTop: '30px', paddingBottom: '50px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem' }}>Student Center</h2>
          <p style={{ color: 'var(--text-secondary)' }}>View assigned homework, submit your responses, and review grades & feedback.</p>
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
        <button className={`tab-btn ${activeTab === 'todo' ? 'active' : ''}`} onClick={() => setActiveTab('todo')}>
          📋 Academic Assignments
        </button>
        <button className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`} onClick={() => setActiveTab('completed')}>
          🎓 My Grades & Submissions
        </button>
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '40px 0' }}>
          <div className="spinner"></div>
        </div>
      )}

      {/* --- TAB 1: ACADEMIC ASSIGNMENTS --- */}
      {!loading && activeTab === 'todo' && (
        <div className="fade-in">
          <h3>Published Assignments ({assignments.length})</h3>
          
          {assignments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              🎓 No assignments published for your enrolled courses yet.
            </div>
          ) : (
            <div className="dashboard-grid">
              {assignments.map(a => {
                const sub = mySubmissions.find(s => s.assignmentId === a.id);
                const hasSubmitted = !!sub;
                const isDeadlinePassed = new Date() > new Date(a.deadline);
                const isGraded = sub?.status === 'Graded';

                return (
                  <div key={a.id} className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <span className="badge badge-student">{a.courseName}</span>
                      {getSubmissionStatus(a.id)}
                    </div>
                    <h4 className="card-title">{a.title}</h4>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '8px' }}>Subject: <b>{a.subjectName}</b> | Teacher: <b>{a.teacherName}</b></p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flexGrow: 1, marginBottom: '16px' }}>{a.description}</p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                      <span>⏳ Deadline: {new Date(a.deadline).toLocaleString()}</span>
                      <span>💯 Max Marks: {a.maxMarks}</span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {isGraded ? (
                        <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setActiveTab('completed')}>
                          View Grade & Feedback
                        </button>
                      ) : isDeadlinePassed && !hasSubmitted ? (
                        <button className="btn btn-danger" style={{ width: '100%', cursor: 'not-allowed' }} disabled>
                          ⏰ Closed (Deadline Passed)
                        </button>
                      ) : (
                        <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => handleOpenSubmit(a)}>
                          {hasSubmitted ? '✏️ Edit Submission' : '📤 Submit Response'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- TAB 2: COMPLETED GRADES --- */}
      {!loading && activeTab === 'completed' && (
        <div className="fade-in">
          <h3>My Submissions ({mySubmissions.length})</h3>
          
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Assignment</th>
                  <th>Submitted At</th>
                  <th>Status</th>
                  <th>Grade</th>
                  <th>Teacher Feedback</th>
                </tr>
              </thead>
              <tbody>
                {mySubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>You haven't submitted any assignments yet.</td>
                  </tr>
                ) : (
                  mySubmissions.map(sub => (
                    <tr key={sub.id}>
                      <td style={{ fontWeight: 600 }}>{sub.assignmentTitle}</td>
                      <td>{new Date(sub.submittedAt).toLocaleString()}</td>
                      <td>
                        <span className={`badge badge-${sub.status.toLowerCase()}`}>{sub.status}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        {sub.status === 'Graded' ? `${sub.marks} / ${sub.maxMarks}` : '--'}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', maxWidth: '300px' }}>
                        {sub.feedback || <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>Pending review...</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- SUBMIT WORK MODAL --- */}
      {showSubmitModal && selectedAssignment && (
        <div className="modal-overlay">
          <div className="modal-content fade-in" style={{ maxWidth: '600px' }}>
            <h3>{isEditingSubmission ? 'Modify Your Submission' : 'Submit Assignment Response'}</h3>
            <div style={{ marginTop: '16px', padding: '12px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', fontSize: '0.9rem' }}>
              <p>📖 <b>Subject:</b> {selectedAssignment.subjectName}</p>
              <p>📝 <b>Title:</b> {selectedAssignment.title}</p>
              <p>⏳ <b>Deadline:</b> {new Date(selectedAssignment.deadline).toLocaleString()}</p>
            </div>

            <form onSubmit={handleSubSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Response Content / Homework Answer</label>
                <textarea
                  className="form-input"
                  style={{ minHeight: '200px' }}
                  required
                  placeholder="Type your response or copy-paste your assignment answer here..."
                  value={submittedContent}
                  onChange={e => setSubmittedContent(e.target.value)}
                ></textarea>
              </div>

              {new Date() > new Date(selectedAssignment.deadline) && (
                <div style={{
                  backgroundColor: 'var(--danger-bg)', color: 'var(--danger)',
                  padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.85rem', fontWeight: 600
                }}>
                  ⚠️ Warning: The deadline has passed. This will be flagged as a LATE submission.
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowSubmitModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {isEditingSubmission ? 'Update Response' : 'Submit Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
