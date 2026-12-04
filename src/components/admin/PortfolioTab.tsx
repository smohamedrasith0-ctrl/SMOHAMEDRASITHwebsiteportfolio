import React, { useState, useEffect } from 'react';
import { Plus, Edit3, Trash2, Eye, EyeOff, X, Upload, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { Project } from '../../types';
import { adminFetch } from '../../utils/adminAuth';

export const PortfolioTab: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProject, setEditingProject] = useState<Partial<Project> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(prev => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const fetchProjects = async () => {
    try {
      const res = await adminFetch('/api/admin/projects');
      const data = await res.json();
      if (data.success) {
        setProjects(data.projects);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    const url = editingProject.id ? `/api/admin/projects/${editingProject.id}` : '/api/admin/projects';
    const method = editingProject.id ? 'PUT' : 'POST';

    try {
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingProject)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setEditingProject(null);
        await fetchProjects();
        showFeedback('success', editingProject.id ? 'Project updated successfully.' : 'Project added successfully.');
      } else {
        showFeedback('error', data.error || 'Failed to save project.');
      }
    } catch (err) {
      showFeedback('error', 'Error saving project.');
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await adminFetch(`/api/admin/projects/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setProjects(prev => prev.filter(p => String(p.id) !== String(id)));
        setConfirmDeleteId(null);
        showFeedback('success', 'Project permanently deleted.');
      } else {
        showFeedback('error', data.error || 'Failed to delete project.');
      }
    } catch (err) {
      console.error(err);
      showFeedback('error', 'Error deleting project.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleTogglePublish = async (project: Project) => {
    try {
      const updated = { ...project, published: project.published ? 0 : 1 };
      await adminFetch(`/api/admin/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      fetchProjects();
    } catch (err) {
      console.error(err);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await adminFetch('/api/admin/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileData: reader.result, filename: file.name })
        });
        const data = await res.json();
        if (data.success) {
          setEditingProject(prev => prev ? { ...prev, imageUrl: data.url } : null);
          showFeedback('success', 'Image uploaded successfully.');
        } else {
          showFeedback('error', data.error || 'Upload failed.');
        }
      } catch (err) {
        showFeedback('error', 'Upload error.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">Portfolio Management</h3>
          <p className="text-xs text-slate-400">Add, edit, publish or permanently delete portfolio website projects.</p>
        </div>
        <button
          onClick={() => {
            setEditingProject({
              title: '',
              category: 'Business Websites',
              description: '',
              imageUrl: '',
              projectUrl: '',
              completionDate: '2026',
              orderIndex: projects.length + 1,
              published: 1
            });
            setIsModalOpen(true);
          }}
          className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-blue-600/25 transition-all text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Project</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-center space-x-2 px-4 py-3 rounded-2xl border text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-slate-400">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-16 text-center space-y-3">
          <ImageIcon className="w-10 h-10 text-slate-600 mx-auto" />
          <h4 className="font-bold text-white text-lg">No Portfolio Projects Yet</h4>
          <p className="text-slate-400 text-sm">Click "Add New Project" above to showcase your first website project.</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Project</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {projects.map((project) => (
                  <tr key={project.id} className="hover:bg-slate-950/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-3">
                        <img
                          src={project.imageUrl || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400'}
                          alt={project.title}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-800 bg-slate-950"
                        />
                        <div>
                          <div className="font-bold text-white">{project.title}</div>
                          <div className="text-xs text-slate-400">{project.completionDate}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold border border-blue-500/20 whitespace-nowrap">
                        {project.category}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(project)}
                        className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          project.published ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {project.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{project.published ? 'Published' : 'Hidden'}</span>
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {confirmDeleteId === project.id ? (
                        <div className="inline-flex items-center space-x-2">
                          <button
                            type="button"
                            disabled={deletingId === project.id}
                            onClick={() => handleDelete(project.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            {deletingId === project.id ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProject(project);
                              setIsModalOpen(true);
                            }}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors inline-flex items-center justify-center"
                            title="Edit Project"
                          >
                            <Edit3 className="w-4 h-4 text-cyan-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(project.id)}
                            className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors inline-flex items-center justify-center"
                            title="Delete Project"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit / Add Modal */}
      {isModalOpen && editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-white">
                {editingProject.id ? 'Edit Portfolio Project' : 'Add New Portfolio Project'}
              </h3>
              <button
                type="button"
                onClick={() => { setIsModalOpen(false); setEditingProject(null); }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Project Title *</label>
                  <input
                    type="text"
                    required
                    value={editingProject.title || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Category *</label>
                  <select
                    value={editingProject.category || 'Business Websites'}
                    onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Business Websites">Business Websites</option>
                    <option value="E-commerce Websites">E-commerce Websites</option>
                    <option value="Real Estate Websites">Real Estate Websites</option>
                    <option value="Jewellery Websites">Jewellery Websites</option>
                    <option value="Restaurant Websites">Restaurant Websites</option>
                    <option value="Portfolio Websites">Portfolio Websites</option>
                    <option value="Landing Pages">Landing Pages</option>
                    <option value="Custom Websites">Custom Websites</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Project Description *</label>
                <textarea
                  required
                  rows={3}
                  value={editingProject.description || ''}
                  onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 resize-none"
                ></textarea>
              </div>

              {/* Common Project Image */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">Project Image (Common)</label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  {editingProject.imageUrl && (
                    <img
                      src={editingProject.imageUrl}
                      alt="Preview"
                      className="w-24 h-16 rounded-xl object-cover border border-slate-800 shrink-0"
                    />
                  )}
                  <div className="flex-1 w-full flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={editingProject.imageUrl || ''}
                      onChange={(e) => setEditingProject({ ...editingProject, imageUrl: e.target.value })}
                      placeholder="Paste image URL or upload file..."
                      className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    />
                    <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 shrink-0">
                      <Upload className="w-4 h-4 text-cyan-400" />
                      <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Live Website URL</label>
                  <input
                    type="text"
                    value={editingProject.projectUrl || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, projectUrl: e.target.value })}
                    placeholder="https://example.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Completion Date</label>
                  <input
                    type="text"
                    value={editingProject.completionDate || ''}
                    onChange={(e) => setEditingProject({ ...editingProject, completionDate: e.target.value })}
                    placeholder="Jan 2026"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-4 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); setEditingProject(null); }}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold text-sm shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
