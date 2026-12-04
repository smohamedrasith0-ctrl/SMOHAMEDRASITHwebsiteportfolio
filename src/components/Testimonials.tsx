import React from 'react';
import { Star, Quote } from 'lucide-react';
import { Testimonial } from '../types';

interface TestimonialsProps {
  testimonials: Testimonial[];
}

export const Testimonials: React.FC<TestimonialsProps> = ({ testimonials }) => {
  return (
    <section id="testimonials" className="py-24 bg-slate-900 text-slate-100 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
            <span>Client Reviews</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            What Clients Say
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            Read success stories from founders, directors, and business owners who partnered with me.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-slate-950 border border-slate-800 rounded-3xl p-8 shadow-xl flex flex-col justify-between space-y-6 relative group hover:border-blue-500/50 transition-all duration-300"
            >
              <div className="absolute top-6 right-8 text-slate-800 group-hover:text-blue-500/25 transition-colors">
                <Quote className="w-12 h-12" />
              </div>

              <div className="space-y-4 relative z-10">
                <div className="flex items-center space-x-1">
                  {[...Array(t.rating || 5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                </div>

                <p className="text-slate-300 text-sm leading-relaxed italic">
                  "{t.content}"
                </p>
              </div>

              <div className="flex items-center space-x-4 pt-6 border-t border-slate-800/80 relative z-10">
                <img
                  src={t.avatarUrl || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200'}
                  alt={t.clientName}
                  className="w-12 h-12 rounded-full object-cover border border-slate-700"
                />
                <div>
                  <h4 className="font-bold text-white text-sm">{t.clientName}</h4>
                  <p className="text-xs text-slate-400">{t.clientRole}, <span className="text-cyan-400">{t.clientCompany}</span></p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
