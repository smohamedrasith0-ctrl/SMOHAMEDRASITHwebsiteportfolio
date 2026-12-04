import React from 'react';
import { X, ExternalLink, Calendar, Tag } from 'lucide-react';
import { Project } from '../types';
import { getSafeHref } from '../utils/safeUrl';

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  if (!project) return null;
  const safeProjectUrl = getSafeHref(project.projectUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-slate-900/90 backdrop-blur-md px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
              {project.category}
            </span>
            <h3 className="text-xl font-bold text-white truncate max-w-md">{project.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-8">
          {/* Common Project Image Preview */}
          <div className="flex justify-center bg-slate-950 p-4 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="w-full max-w-3xl bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-2xl aspect-video">
              <img
                src={project.imageUrl || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800'}
                alt={project.title}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </div>
          </div>

          {/* Project Details Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <h4 className="text-lg font-bold text-white">About the Project</h4>
              <p className="text-slate-300 text-sm leading-relaxed">
                {project.description}
              </p>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center space-x-3 text-slate-300">
                  <Calendar className="w-5 h-5 text-blue-400" />
                  <div>
                    <div className="text-xs text-slate-400">Completion Date</div>
                    <div className="text-sm font-semibold text-white">{project.completionDate}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 text-slate-300">
                  <Tag className="w-5 h-5 text-cyan-400" />
                  <div>
                    <div className="text-xs text-slate-400">Category</div>
                    <div className="text-sm font-semibold text-white">{project.category}</div>
                  </div>
                </div>
              </div>

              {safeProjectUrl && (
                <a
                  href={safeProjectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/25 transition-all duration-300"
                >
                  <span>Visit Live Website</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
