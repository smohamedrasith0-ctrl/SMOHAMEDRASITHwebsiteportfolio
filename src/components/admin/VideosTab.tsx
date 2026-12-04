import React, { useState, useEffect } from 'react';
import { Plus, Edit3, Trash2, Eye, EyeOff, X, Upload, CheckCircle2, AlertCircle, Video, Film } from 'lucide-react';
import { VideoItem } from '../../types';
import { adminFetch } from '../../utils/adminAuth';

export const VideosTab: React.FC = () => {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingVideo, setEditingVideo] = useState<Partial<VideoItem> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [uploadingField, setUploadingField] = useState<'video' | 'thumbnail' | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetchVideos();
  }, []);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(prev => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const fetchVideos = async () => {
    try {
      const res = await adminFetch('/api/admin/videos');
      const data = await res.json();
      if (data.success) {
        setVideos(data.videos);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVideo) return;

    const url = editingVideo.id ? `/api/admin/videos/${editingVideo.id}` : '/api/admin/videos';
    const method = editingVideo.id ? 'PUT' : 'POST';

    try {
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingVideo)
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setEditingVideo(null);
        await fetchVideos();
        showFeedback('success', editingVideo.id ? 'Video updated successfully.' : 'Video added successfully.');
      } else {
        showFeedback('error', data.error || 'Failed to save video.');
      }
    } catch (err) {
      showFeedback('error', 'Error saving video.');
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await adminFetch(`/api/admin/videos/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setVideos(prev => prev.filter(v => String(v.id) !== String(id)));
        setConfirmDeleteId(null);
        showFeedback('success', 'Video permanently deleted.');
      } else {
        showFeedback('error', data.error || 'Failed to delete video.');
      }
    } catch (err) {
      console.error(err);
      showFeedback('error', 'Error deleting video.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleTogglePublish = async (video: VideoItem) => {
    try {
      const updated = { ...video, published: video.published ? 0 : 1 };
      await adminFetch(`/api/admin/videos/${video.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      });
      fetchVideos();
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'videoUrl' | 'thumbnailUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(fieldName === 'videoUrl' ? 'video' : 'thumbnail');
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
          setEditingVideo(prev => prev ? { ...prev, [fieldName]: data.url } : null);
          showFeedback('success', fieldName === 'videoUrl' ? 'Video uploaded successfully.' : 'Thumbnail uploaded successfully.');
        } else {
          showFeedback('error', data.error || 'Upload failed.');
        }
      } catch (err) {
        showFeedback('error', 'Upload error. File may exceed server limit.');
      } finally {
        setUploadingField(null);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">Videos & Advertisement Management</h3>
          <p className="text-xs text-slate-400">Upload promotional videos, service walkthroughs, or YouTube/Vimeo presentations shown in the dedicated Video section.</p>
        </div>
        <button
          onClick={() => {
            setEditingVideo({
              title: '',
              description: '',
              videoUrl: '',
              thumbnailUrl: '',
              orderIndex: videos.length + 1,
              published: 1
            });
            setIsModalOpen(true);
          }}
          className="flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-600/25 transition-all text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Video</span>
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
        <div className="text-center py-20 text-slate-400">Loading videos...</div>
      ) : videos.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-16 text-center space-y-3">
          <Film className="w-10 h-10 text-slate-600 mx-auto" />
          <h4 className="font-bold text-white text-lg">No Advertisement Videos Yet</h4>
          <p className="text-slate-400 text-sm">Click "Add New Video" above to upload a video file or paste a video link for your website.</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Video</th>
                  <th className="py-4 px-6">Description</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {videos.map((video) => (
                  <tr key={video.id} className="hover:bg-slate-950/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                          {video.thumbnailUrl ? (
                            <img src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-cover" />
                          ) : (
                            <Video className="w-5 h-5 text-emerald-400" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-white">{video.title}</div>
                          <div className="text-xs text-slate-500 truncate max-w-[200px]">{video.videoUrl}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-slate-300 text-xs max-w-xs truncate">
                      {video.description}
                    </td>
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(video)}
                        className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          video.published ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {video.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{video.published ? 'Published' : 'Hidden'}</span>
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {confirmDeleteId === video.id ? (
                        <div className="inline-flex items-center space-x-2">
                          <button
                            type="button"
                            disabled={deletingId === video.id}
                            onClick={() => handleDelete(video.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            {deletingId === video.id ? 'Deleting...' : 'Confirm Delete'}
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
                              setEditingVideo(video);
                              setIsModalOpen(true);
                            }}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors inline-flex items-center justify-center"
                            title="Edit Video"
                          >
                            <Edit3 className="w-4 h-4 text-cyan-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(video.id)}
                            className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors inline-flex items-center justify-center"
                            title="Delete Video"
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

      {/* Add / Edit Video Modal */}
      {isModalOpen && editingVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-white">
                {editingVideo.id ? 'Edit Video' : 'Add Advertisement / Presentation Video'}
              </h3>
              <button
                type="button"
                onClick={() => { setIsModalOpen(false); setEditingVideo(null); }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Video Title *</label>
                <input
                  type="text"
                  required
                  value={editingVideo.title || ''}
                  onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                  placeholder="e.g. How We Build High-Converting Business Websites"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Description</label>
                <textarea
                  rows={3}
                  value={editingVideo.description || ''}
                  onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                  placeholder="Short description of what this advertisement or presentation covers..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 resize-none"
                ></textarea>
              </div>

              {/* Video Source */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                  Video File or Link (YouTube, Vimeo, or Upload MP4) *
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    value={editingVideo.videoUrl || ''}
                    onChange={(e) => setEditingVideo({ ...editingVideo, videoUrl: e.target.value })}
                    placeholder="https://youtube.com/watch?v=... or upload video"
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                  <label className="cursor-pointer bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 shrink-0">
                    <Video className="w-4 h-4 text-emerald-400" />
                    <span>{uploadingField === 'video' ? 'Uploading Video...' : 'Upload Video'}</span>
                    <input type="file" accept="video/*" onChange={(e) => handleFileUpload(e, 'videoUrl')} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Optional Thumbnail */}
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                  Optional Cover Thumbnail
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={editingVideo.thumbnailUrl || ''}
                    onChange={(e) => setEditingVideo({ ...editingVideo, thumbnailUrl: e.target.value })}
                    placeholder="Paste thumbnail image URL or upload..."
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                  <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 shrink-0">
                    <Upload className="w-4 h-4 text-cyan-400" />
                    <span>{uploadingField === 'thumbnail' ? 'Uploading...' : 'Upload Thumbnail'}</span>
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'thumbnailUrl')} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-4 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); setEditingVideo(null); }}
                  className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingField !== null}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-semibold text-sm shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50"
                >
                  {uploadingField ? 'Uploading...' : 'Save Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
