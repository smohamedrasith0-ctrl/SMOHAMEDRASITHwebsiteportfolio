import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Portfolio } from './components/Portfolio';
import { Videos } from './components/Videos';
import { Services } from './components/Services';
import { About } from './components/About';
import { Skills } from './components/Skills';
import { Testimonials } from './components/Testimonials';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { AdminLogin } from './components/AdminLogin';
import { AdminDashboard } from './components/AdminDashboard';
import { PortfolioLock } from './components/PortfolioLock';
import { WebsiteSettings, Project, VideoItem, Service, Testimonial, SocialLink, Skill } from './types';
import { clearAdminToken, getAdminToken, setAdminToken, setUnauthorizedHandler } from './utils/adminAuth';
import { getPortfolioToken, setPortfolioToken } from './utils/portfolioAuth';

export default function App() {
  const [settings, setSettings] = useState<WebsiteSettings>({} as WebsiteSettings);
  const [projects, setProjects] = useState<Project[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [portfolioUnlocked, setPortfolioUnlocked] = useState(true);
  const [loading, setLoading] = useState(true);

  // Admin state
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [showAdminDashboard, setShowAdminDashboard] = useState(false);
  const [adminUser, setAdminUser] = useState<any>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    fetchPublicData();

    setUnauthorizedHandler(() => {
      setIsAdminLoggedIn(false);
      setShowAdminDashboard(false);
      setAdminUser(null);
      setShowLoginModal(true);
    });

    const isAdminRoute = window.location.pathname === '/admin';
    if (getAdminToken()) {
      setIsAdminLoggedIn(true);
      if (isAdminRoute) {
        setShowAdminDashboard(true);
      }
    } else if (isAdminRoute) {
      setShowLoginModal(true);
    }

    return () => setUnauthorizedHandler(null);
  }, []);

  const fetchPublicData = async (overridePortfolioToken?: string) => {
    try {
      const headers: Record<string, string> = {};
      const pToken = overridePortfolioToken ?? getPortfolioToken();
      if (pToken) {
        headers['X-Portfolio-Token'] = pToken;
      }
      const res = await fetch('/api/public/data', { headers });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        setPortfolioUnlocked(data.portfolioUnlocked !== false);
        setProjects(data.projects || []);
        setVideos(data.videos || []);
        setServices(data.services || []);
        setTestimonials(data.testimonials || []);
        setSocialLinks(data.socialLinks || []);
        setSkills(data.skills || []);

        if (data.settings.seoTitle) document.title = data.settings.seoTitle;
        if (data.settings.seoDescription) {
          const metaDesc = document.querySelector('meta[name="description"]');
          if (metaDesc) metaDesc.setAttribute('content', data.settings.seoDescription);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLoginSuccess = (token: string, user: any) => {
    setAdminToken(token);
    setIsAdminLoggedIn(true);
    setAdminUser(user);
    setShowLoginModal(false);
    setShowAdminDashboard(true);
  };

  const handleLogout = () => {
    clearAdminToken();
    setIsAdminLoggedIn(false);
    setShowAdminDashboard(false);
    setAdminUser(null);
    fetchPublicData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-100">
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-medium text-slate-400">Loading DevPort Pro...</p>
        </div>
      </div>
    );
  }

  if (isAdminLoggedIn && showAdminDashboard) {
    return (
      <AdminDashboard
        adminUser={adminUser}
        onProfileUpdated={(updatedAdmin) => setAdminUser(updatedAdmin)}
        onLogout={handleLogout}
        onClose={() => {
          setShowAdminDashboard(false);
          if (window.location.pathname === '/admin') {
            window.history.replaceState(null, '', '/');
          }
          fetchPublicData();
        }}
      />
    );
  }

  const handlePortfolioUnlocked = (token: string) => {
    setPortfolioToken(token);
    fetchPublicData(token);
  };

  if (settings.portfolioPasswordEnabled === 'true' && !portfolioUnlocked && settings.portfolioLockScope === 'site') {
    return (
      <>
        <PortfolioLock mode="site" settings={settings} onUnlocked={handlePortfolioUnlocked} />
        {showLoginModal && (
          <AdminLogin
            onLoginSuccess={handleAdminLoginSuccess}
            onClose={() => {
              setShowLoginModal(false);
              if (window.location.pathname === '/admin') {
                window.history.replaceState(null, '', '/');
              }
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      <Navbar
        settings={settings}
        whatsappNumber={settings.whatsappNumber || '+15550192834'}
        hasVideos={videos.length > 0}
      />

      <main>
        <Hero settings={settings} whatsappNumber={settings.whatsappNumber || '+15550192834'} />

        {settings.sectionPortfolio !== 'false' && (
          <Portfolio
            projects={projects}
            settings={settings}
            locked={settings.portfolioPasswordEnabled === 'true' && !portfolioUnlocked}
            onUnlocked={handlePortfolioUnlocked}
          />
        )}
        {settings.sectionVideos !== 'false' && <Videos videos={videos} />}
        {settings.sectionServices !== 'false' && <Services services={services} />}
        {settings.sectionAbout !== 'false' && <About settings={settings} />}
        {settings.sectionSkills !== 'false' && <Skills skills={skills} />}
        {settings.sectionTestimonials !== 'false' && <Testimonials testimonials={testimonials} />}
        {settings.sectionContact !== 'false' && <Contact settings={settings} />}
      </main>

      <Footer
        settings={settings}
        socialLinks={socialLinks}
      />

      <WhatsAppWidget
        whatsappNumber={settings.whatsappNumber || '+15550192834'}
        welcomeMessage={settings.whatsappWelcome || 'Hello! I am interested in hiring you for a website project. Let us discuss!'}
        enabled={settings.whatsappSupportEnabled !== 'false'}
      />

      {showLoginModal && (
        <AdminLogin
          onLoginSuccess={handleAdminLoginSuccess}
          onClose={() => {
            setShowLoginModal(false);
            if (window.location.pathname === '/admin') {
              window.history.replaceState(null, '', '/');
            }
          }}
        />
      )}
    </div>
  );
}
