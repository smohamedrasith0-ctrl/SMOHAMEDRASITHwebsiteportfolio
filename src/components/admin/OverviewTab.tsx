import React, { useEffect, useState } from 'react';
import { Layers, CheckCircle2, EyeOff, MessageSquare, Clock, Globe, ArrowRight } from 'lucide-react';
import { adminFetch } from '../../utils/adminAuth';

interface OverviewTabProps {
  onNavigateTab: (tab: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ onNavigateTab }) => {
  const [stats, setStats] = useState<any>({
    totalProjects: 0,
    publishedProjects: 0,
    unpublishedProjects: 0,
    totalEnquiries: 0,
    pendingEnquiries: 0
  });
  const [recentEnquiries, setRecentEnquiries] = useState<any[]>([]);
  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await adminFetch('/api/admin/stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setRecentEnquiries(data.recentEnquiries || []);
        setRecentProjects(data.recentProjects || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-400">Loading overview...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Stats Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Projects</span>
            <div className="text-3xl font-extrabold text-white">{stats.totalProjects}</div>
            <div className="text-xs text-emerald-400 flex items-center gap-1 mt-1">
              <span>{stats.publishedProjects} Published</span> • <span>{stats.unpublishedProjects} Hidden</span>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-blue-600/10 text-blue-400">
            <Layers className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Contact Enquiries</span>
            <div className="text-3xl font-extrabold text-white">{stats.totalEnquiries}</div>
            <div className="text-xs text-amber-400 flex items-center gap-1 mt-1">
              <span>{stats.pendingEnquiries} Pending Review</span>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-amber-600/10 text-amber-400">
            <MessageSquare className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Website Status</span>
            <div className="text-2xl font-extrabold text-emerald-400 flex items-center gap-2 mt-1">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
              Online / Live
            </div>
            <div className="text-xs text-slate-400 mt-1">Database & API Active</div>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-600/10 text-emerald-400">
            <Globe className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Published Ratio</span>
            <div className="text-3xl font-extrabold text-white">
              {stats.totalProjects ? Math.round((stats.publishedProjects / stats.totalProjects) * 100) : 0}%
            </div>
            <div className="text-xs text-cyan-400 mt-1">Active on Portfolio</div>
          </div>
          <div className="p-4 rounded-2xl bg-cyan-600/10 text-cyan-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>
        </div>
      </div>

      {/* Recent Enquiries & Projects */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Recent Enquiries */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Recent Enquiries</h3>
            <button
              onClick={() => onNavigateTab('enquiries')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {recentEnquiries.length === 0 ? (
              <p className="text-slate-500 text-sm py-8 text-center">No enquiries received yet.</p>
            ) : (
              recentEnquiries.map((enq) => (
                <div key={enq.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-sm">{enq.name}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        enq.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {enq.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate max-w-xs">{enq.message}</p>
                  </div>
                  <span className="text-[11px] text-slate-500">{new Date(enq.created_at).toLocaleDateString()}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Projects */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Recent Projects</h3>
            <button
              onClick={() => onNavigateTab('portfolio')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <span>Manage Portfolio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            {recentProjects.length === 0 ? (
              <p className="text-slate-500 text-sm py-8 text-center">No projects added yet.</p>
            ) : (
              recentProjects.map((proj) => (
                <div key={proj.id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <img src={proj.imageUrl} alt={proj.title} className="w-10 h-10 rounded-xl object-cover border border-slate-800" />
                    <div>
                      <h4 className="font-bold text-white text-sm truncate max-w-[200px]">{proj.title}</h4>
                      <span className="text-xs text-cyan-400">{proj.category}</span>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-semibold ${
                    proj.published ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {proj.published ? 'Published' : 'Hidden'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
