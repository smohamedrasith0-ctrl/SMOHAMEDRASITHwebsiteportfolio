import React from 'react';
import { Atom, FileCode, Palette, Server, Database, Network } from 'lucide-react';
import { Skill } from '../types';

interface SkillsProps {
  skills: Skill[];
}

const iconMap: Record<string, any> = {
  Atom,
  FileCode,
  Palette,
  Server,
  Database,
  Network
};

export const Skills: React.FC<SkillsProps> = ({ skills }) => {
  return (
    <section id="skills" className="py-24 bg-slate-950 text-slate-100 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <span>Technical Stack</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Skills & Modern Technologies
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            Equipped with industry-leading frameworks, languages, and tools to build robust applications.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {skills.map((skill) => {
            const IconComponent = iconMap[skill.icon] || Atom;
            return (
              <div
                key={skill.id}
                className="bg-slate-900 border border-slate-800 rounded-3xl p-6 hover:border-cyan-500/40 transition-all duration-300 shadow-xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-3 rounded-2xl bg-blue-600/10 text-cyan-400">
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-base">{skill.name}</h4>
                      <span className="text-xs text-slate-400">{skill.category}</span>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-cyan-400">{skill.level}%</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="bg-gradient-to-r from-blue-600 to-cyan-400 h-full rounded-full transition-all duration-1000"
                    style={{ width: `${skill.level}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
