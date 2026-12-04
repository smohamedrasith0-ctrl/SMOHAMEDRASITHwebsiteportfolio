import React from 'react';
import { Briefcase, ShoppingBag, Home, Utensils, Code, Zap, CheckCircle2 } from 'lucide-react';
import { Service } from '../types';

interface ServicesProps {
  services: Service[];
}

const iconMap: Record<string, any> = {
  Briefcase,
  ShoppingBag,
  Home,
  Utensils,
  Code,
  Zap
};

export const Services: React.FC<ServicesProps> = ({ services }) => {
  return (
    <section id="services" className="py-24 bg-slate-950 text-slate-100 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
            <span>Expertise & Offerings</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Professional Web Development Services
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            End-to-end digital solutions designed to elevate your brand, engage customers, and scale your revenue.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service) => {
            const IconComponent = iconMap[service.icon] || Code;
            return (
              <div
                key={service.id}
                className="bg-slate-900 border border-slate-800 rounded-3xl p-8 hover:border-blue-500/50 transition-all duration-300 group hover:-translate-y-1 shadow-xl flex flex-col justify-between"
              >
                <div className="space-y-6">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 p-0.5 shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform">
                    <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                      <IconComponent className="w-7 h-7 text-cyan-400" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors">
                      {service.title}
                    </h3>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-800 flex items-center space-x-2 text-xs text-cyan-400 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Production Ready & Responsive</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
