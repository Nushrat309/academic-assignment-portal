'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/utils/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface Course {
  id: string;
  name: string;
  code: string;
  description: string;
  createdAt: string;
  studentCount: number;
  subjectCount: number;
}

interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
  createdAt: string;
}

interface CourseSubject {
  courseSubjectId: string;
  courseId: string;
  courseName: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string | null;
  teacherName: string | null;
}

interface EnrolledStudent {
  enrollmentId: string;
  studentId: string;
  name: string;
  email: string;
  enrolledAt: string;
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Data states
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [assignments, setAssignments] = useState<CourseSubject[]>([]);
  
  // Assignments & Submissions overview
  const [allAssignments, setAllAssignments] = useState<any[]>([]);
  const [selectedAssignId, setSelectedAssignId] = useState<string>('');
  const [assignSubmissions, setAssignSubmissions] = useState<any[]>([]);

  // Modals and Forms
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({ id: '', name: '', email: '', password: '', role: 'Student' });
  const [isEditingUser, setIsEditingUser] = useState(false);

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [courseForm, setCourseForm] = useState({ id: '', name: '', code: '', description: '' });
  const [isEditingCourse, setIsEditingCourse] = useState(false);

  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [subjectForm, setSubjectForm] = useState({ id: '', name: '', code: '', description: '' });
  const [isEditingSubject, setIsEditingSubject] = useState(false);

  // Enrollments
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [enrollForm, setEnrollForm] = useState({ courseId: '', studentId: '' });
  const [selectedCourseStudents, setSelectedCourseStudents] = useState<EnrolledStudent[]>([]);
  const [selectedCourseForStudents, setSelectedCourseForStudents] = useState<string>('');

  // Assign Subject
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ courseId: '', subjectId: '', teacherId: '' });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'users') {
        const data = await api.get<User[]>('/users');
        setUsers(data);
      } else if (activeTab === 'courses') {
        const data = await api.get<Course[]>('/courses');
        setCourses(data);
      } else if (activeTab === 'subjects') {
        const data = await api.get<Subject[]>('/subjects');
        setSubjects(data);
        const assigns = await api.get<CourseSubject[]>('/subjects/assignments');
        setAssignments(assigns);
      } else if (activeTab === 'overview') {
        const data = await api.get<any[]>('/assignments');
        setAllAssignments(data);
        if (data.length > 0 && !selectedAssignId) {
          fetchAssignSubmissions(data[0].id);
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch data.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignSubmissions = async (assignmentId: string) => {
    setSelectedAssignId(assignmentId);
    if (!assignmentId) {
      setAssignSubmissions([]);
      return;
    }
    try {
      const data = await api.get<any[]>(`/submissions/assignment/${assignmentId}/list`);
      setAssignSubmissions(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch submissions for this assignment.');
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

  // --- USER HANDLERS ---
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditingUser) {
        await api.put(`/users/${userForm.id}`, {
          name: userForm.name,
          email: userForm.email,
          role: userForm.role,
          password: userForm.password || null
        });
        handleFlash('User updated successfully.');
      } else {
        await api.post('/users', userForm);
        handleFlash('User created successfully.');
      }
      setShowUserModal(false);
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'User action failed.', false);
    }
  };

  const handleEditUser = (u: User) => {
    setUserForm({ id: u.id, name: u.name, email: u.email, password: '', role: u.role });
    setIsEditingUser(true);
    setShowUserModal(true);
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    try {
      await api.delete(`/users/${id}`);
      handleFlash('User deleted successfully.');
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'Delete user failed.', false);
    }
  };

  // --- COURSE HANDLERS ---
  const handleCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditingCourse) {
        await api.put(`/courses/${courseForm.id}`, courseForm);
        handleFlash('Course updated successfully.');
      } else {
        await api.post('/courses', courseForm);
        handleFlash('Course created successfully.');
      }
      setShowCourseModal(false);
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'Course action failed.', false);
    }
  };

  const handleEditCourse = (c: Course) => {
    setCourseForm({ id: c.id, name: c.name, code: c.code, description: c.description });
    setIsEditingCourse(true);
    setShowCourseModal(true);
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm('Are you sure you want to delete this course?')) return;
    try {
      await api.delete(`/courses/${id}`);
      handleFlash('Course deleted successfully.');
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'Delete course failed.', false);
    }
  };

  // --- ENROLLMENT HANDLERS ---
  const handleEnrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/courses/${enrollForm.courseId}/enroll`, { studentId: enrollForm.studentId });
      handleFlash('Student enrolled successfully.');
      setShowEnrollModal(false);
      if (selectedCourseForStudents === enrollForm.courseId) {
        fetchEnrolledStudents(enrollForm.courseId);
      }
    } catch (err: any) {
      handleFlash(err?.message || 'Enrollment failed.', false);
    }
  };

  const fetchEnrolledStudents = async (courseId: string) => {
    setSelectedCourseForStudents(courseId);
    try {
      const data = await api.get<EnrolledStudent[]>(`/courses/${courseId}/students`);
      setSelectedCourseStudents(data);
    } catch (err: any) {
      handleFlash(err?.message || 'Failed to fetch enrolled students.', false);
    }
  };

  const handleUnenroll = async (courseId: string, studentId: string) => {
    if (!confirm('Unenroll this student?')) return;
    try {
      await api.post(`/courses/${courseId}/unenroll/${studentId}`);
      handleFlash('Student unenrolled.');
      fetchEnrolledStudents(courseId);
    } catch (err: any) {
      handleFlash(err?.message || 'Unenrollment failed.', false);
    }
  };

  // --- SUBJECT HANDLERS ---
  const handleSubjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditingSubject) {
        await api.put(`/subjects/${subjectForm.id}`, subjectForm);
        handleFlash('Subject updated successfully.');
      } else {
        await api.post('/subjects', subjectForm);
        handleFlash('Subject created successfully.');
      }
      setShowSubjectModal(false);
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'Subject action failed.', false);
    }
  };

  const handleEditSubject = (s: Subject) => {
    setSubjectForm({ id: s.id, name: s.name, code: s.code, description: s.description });
    setIsEditingSubject(true);
    setShowSubjectModal(true);
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this subject?')) return;
    try {
      await api.delete(`/subjects/${id}`);
      handleFlash('Subject deleted successfully.');
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'Delete subject failed.', false);
    }
  };

  // --- ASSIGN SUBJECT HANDLERS ---
  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/subjects/assign', {
        courseId: assignForm.courseId,
        subjectId: assignForm.subjectId,
        teacherId: assignForm.teacherId || null
      });
      handleFlash('Subject assigned to course successfully.');
      setShowAssignModal(false);
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'Assignment failed.', false);
    }
  };

  const handleRemoveAssignment = async (id: string) => {
    if (!confirm('Remove this subject assignment?')) return;
    try {
      await api.delete(`/subjects/assign/${id}`);
      handleFlash('Subject assignment removed.');
      fetchData();
    } catch (err: any) {
      handleFlash(err?.message || 'Removal failed.', false);
    }
  };

  return (
    <main className="container" style={{ paddingTop: '30px', paddingBottom: '50px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem' }}>Admin Control Center</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Configure users, courses, subjects, and view academic assignments.</p>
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
        <button className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
          👥 Users
        </button>
        <button className={`tab-btn ${activeTab === 'courses' ? 'active' : ''}`} onClick={() => setActiveTab('courses')}>
          🏫 Courses & Enrollment
        </button>
        <button className={`tab-btn ${activeTab === 'subjects' ? 'active' : ''}`} onClick={() => setActiveTab('subjects')}>
          📖 Subjects & Assignments
        </button>
        <button className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          📊 Assignments & Submissions
        </button>
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', margin: '40px 0' }}>
          <div className="spinner"></div>
        </div>
      )}

      {/* --- TAB 1: USERS --- */}
      {!loading && activeTab === 'users' && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3>System Users ({users.length})</h3>
            <button className="btn btn-primary" onClick={() => {
              setUserForm({ id: '', name: '', email: '', password: '', role: 'Student' });
              setIsEditingUser(false);
              setShowUserModal(true);
            }}>
              + Add User
            </button>
          </div>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge badge-${u.role.toLowerCase()}`}>{u.role}</span>
                    </td>
                    <td>
                      <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.8rem', marginRight: '8px' }} onClick={() => handleEditUser(u)}>
                        Edit
                      </button>
                      <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => handleDeleteUser(u.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 2: COURSES --- */}
      {!loading && activeTab === 'courses' && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3>Courses ({courses.length})</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-secondary" onClick={() => setShowEnrollModal(true)}>
                🔗 Enroll Student
              </button>
              <button className="btn btn-primary" onClick={() => {
                setCourseForm({ id: '', name: '', code: '', description: '' });
                setIsEditingCourse(false);
                setShowCourseModal(true);
              }}>
                + Create Course
              </button>
            </div>
          </div>

          <div className="dashboard-grid" style={{ marginBottom: '40px' }}>
            {courses.map(c => (
              <div key={c.id} className="card" style={{ cursor: 'default' }}>
                <span className="badge badge-teacher" style={{ width: 'fit-content', marginBottom: '12px' }}>{c.code}</span>
                <h4 className="card-title">{c.name}</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flexGrow: 1, marginBottom: '16px' }}>{c.description || 'No description provided.'}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                  <span>🎓 {c.studentCount} Students Enrolled</span>
                  <span>📖 {c.subjectCount} Subjects</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary" style={{ flexGrow: 1, padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => fetchEnrolledStudents(c.id)}>
                    View Students
                  </button>
                  <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleEditCourse(c)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleDeleteCourse(c.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {selectedCourseForStudents && (
            <div className="fade-in" style={{ marginTop: '30px' }}>
              <h3>Enrolled Students for {courses.find(c => c.id === selectedCourseForStudents)?.name}</h3>
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Enrolled At</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedCourseStudents.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No students enrolled in this course yet.</td>
                      </tr>
                    ) : (
                      selectedCourseStudents.map(student => (
                        <tr key={student.studentId}>
                          <td style={{ fontWeight: 600 }}>{student.name}</td>
                          <td>{student.email}</td>
                          <td>{new Date(student.enrolledAt).toLocaleDateString()}</td>
                          <td>
                            <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => handleUnenroll(selectedCourseForStudents, student.studentId)}>
                              Unenroll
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

      {/* --- TAB 3: SUBJECTS & ASSIGNMENTS --- */}
      {!loading && activeTab === 'subjects' && (
        <div className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3>Subjects ({subjects.length})</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-secondary" onClick={() => {
                setAssignForm({ courseId: '', subjectId: '', teacherId: '' });
                setShowAssignModal(true);
              }}>
                🔗 Assign Teacher & Course
              </button>
              <button className="btn btn-primary" onClick={() => {
                setSubjectForm({ id: '', name: '', code: '', description: '' });
                setIsEditingSubject(false);
                setShowSubjectModal(true);
              }}>
                + Create Subject
              </button>
            </div>
          </div>

          <div className="dashboard-grid" style={{ marginBottom: '40px' }}>
            {subjects.map(s => (
              <div key={s.id} className="card">
                <span className="badge badge-student" style={{ width: 'fit-content', marginBottom: '12px' }}>{s.code}</span>
                <h4 className="card-title">{s.name}</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flexGrow: 1, marginBottom: '16px' }}>{s.description || 'No description provided.'}</p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary" style={{ flexGrow: 1, padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleEditSubject(s)}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleDeleteSubject(s.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <h3>Active Assignments (Courses + Subjects + Teachers)</h3>
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Subject</th>
                  <th>Assigned Teacher</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No subjects mapped to courses yet.</td>
                  </tr>
                ) : (
                  assignments.map(a => (
                    <tr key={a.courseSubjectId}>
                      <td style={{ fontWeight: 600 }}>{a.courseName}</td>
                      <td>{a.subjectName} ({a.subjectCode})</td>
                      <td>
                        <span className={a.teacherId ? 'badge badge-teacher' : 'badge'} style={{ backgroundColor: a.teacherId ? undefined : '#f1f5f9', color: a.teacherId ? undefined : '#64748b' }}>
                          👤 {a.teacherName || 'Unassigned'}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => handleRemoveAssignment(a.courseSubjectId)}>
                          Remove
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

      {/* --- TAB 4: ASSIGNMENTS & SUBMISSIONS OVERVIEW --- */}
      {!loading && activeTab === 'overview' && (
        <div className="fade-in">
          <div style={{ display: 'flex', gap: '20px', flexDirection: 'column' }}>
            <div style={{ maxWidth: '400px' }}>
              <label className="form-label" style={{ fontWeight: 600 }}>Select Assignment to View Submissions</label>
              <select className="form-input" value={selectedAssignId} onChange={e => fetchAssignSubmissions(e.target.value)}>
                <option value="">-- Choose Assignment --</option>
                {allAssignments.map(a => (
                  <option key={a.id} value={a.id}>{a.title} ({a.courseName} - {a.subjectName})</option>
                ))}
              </select>
            </div>

            {selectedAssignId && (
              <div className="fade-in">
                <h3>Submissions for selected assignment ({assignSubmissions.length})</h3>
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Student Name</th>
                        <th>Submitted At</th>
                        <th>Status</th>
                        <th>Grade</th>
                        <th>Content / Response</th>
                        <th>Feedback</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignSubmissions.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No submissions found for this assignment yet.</td>
                        </tr>
                      ) : (
                        assignSubmissions.map(sub => (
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
                            <td style={{ maxWidth: '250px', whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>
                              {sub.submittedContent}
                            </td>
                            <td style={{ color: 'var(--text-secondary)', maxWidth: '250px' }}>
                              {sub.feedback || <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>No feedback provided yet</span>}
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
        </div>
      )}

      {/* --- MODALS --- */}

      {/* User Modal */}
      {showUserModal && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <h3>{isEditingUser ? 'Edit User Details' : 'Create System User'}</h3>
            <form onSubmit={handleUserSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-input" required value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-input" required value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Password {isEditingUser && '(leave blank to keep unchanged)'}</label>
                <input type="password" className="form-input" required={!isEditingUser} value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-input" value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}>
                  <option value="Student">Student</option>
                  <option value="Teacher">Teacher</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowUserModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Modal */}
      {showCourseModal && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <h3>{isEditingCourse ? 'Edit Course Details' : 'Create Course'}</h3>
            <form onSubmit={handleCourseSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label">Course Name</label>
                <input type="text" className="form-input" required placeholder="e.g. Grade 12 Science" value={courseForm.name} onChange={e => setCourseForm({ ...courseForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Course Code</label>
                <input type="text" className="form-input" required placeholder="e.g. G12-SCI" value={courseForm.code} onChange={e => setCourseForm({ ...courseForm, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" style={{ minHeight: '80px' }} value={courseForm.description} onChange={e => setCourseForm({ ...courseForm, description: e.target.value })}></textarea>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCourseModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Course</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subject Modal */}
      {showSubjectModal && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <h3>{isEditingSubject ? 'Edit Subject Details' : 'Create Subject'}</h3>
            <form onSubmit={handleSubjectSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label">Subject Name</label>
                <input type="text" className="form-input" required placeholder="e.g. Advanced Physics" value={subjectForm.name} onChange={e => setSubjectForm({ ...subjectForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Subject Code</label>
                <input type="text" className="form-input" required placeholder="e.g. PHY-102" value={subjectForm.code} onChange={e => setSubjectForm({ ...subjectForm, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" style={{ minHeight: '80px' }} value={subjectForm.description} onChange={e => setSubjectForm({ ...subjectForm, description: e.target.value })}></textarea>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowSubjectModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Subject</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enroll Student Modal */}
      {showEnrollModal && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <h3>Enroll Student in Course</h3>
            <form onSubmit={handleEnrollSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label">Select Course</label>
                <select className="form-input" required value={enrollForm.courseId} onChange={e => setEnrollForm({ ...enrollForm, courseId: e.target.value })}>
                  <option value="">-- Choose Course --</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Select Student</label>
                <select className="form-input" required value={enrollForm.studentId} onChange={e => setEnrollForm({ ...enrollForm, studentId: e.target.value })}>
                  <option value="">-- Choose Student --</option>
                  {users.filter(u => u.role === 'Student').map(s => <option key={s.id} value={s.id}>{s.name} ({s.email})</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowEnrollModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Enroll Student</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Subject & Teacher Modal */}
      {showAssignModal && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            <h3>Map Subject & Assign Teacher</h3>
            <form onSubmit={handleAssignSubmit} style={{ marginTop: '20px' }}>
              <div className="form-group">
                <label className="form-label">Select Course</label>
                <select className="form-input" required value={assignForm.courseId} onChange={e => setAssignForm({ ...assignForm, courseId: e.target.value })}>
                  <option value="">-- Choose Course --</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Select Subject</label>
                <select className="form-input" required value={assignForm.subjectId} onChange={e => setAssignForm({ ...assignForm, subjectId: e.target.value })}>
                  <option value="">-- Choose Subject --</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Select Teacher (Optional)</label>
                <select className="form-input" value={assignForm.teacherId} onChange={e => setAssignForm({ ...assignForm, teacherId: e.target.value })}>
                  <option value="">-- Unassigned / Choose Teacher --</option>
                  {users.filter(u => u.role === 'Teacher').map(t => <option key={t.id} value={t.id}>{t.name} ({t.email})</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
