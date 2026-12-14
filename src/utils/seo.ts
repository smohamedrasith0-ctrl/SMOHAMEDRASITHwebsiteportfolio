import { WebsiteSettings } from '../types';

function setMetaTag(attr: 'name' | 'property', key: string, content?: string) {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function resolveCanonicalUrl(rawUrl?: string): string {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
    } catch {
      // fallback below
    }
  }
  return window.location.origin + window.location.pathname;
}

function resolveAbsoluteMediaUrl(mediaUrl: string | undefined, canonicalOrigin: string): string | undefined {
  if (!mediaUrl || !mediaUrl.trim()) return undefined;
  try {
    return new URL(mediaUrl, canonicalOrigin).toString();
  } catch {
    return undefined;
  }
}

export function applySeoMetadata(settings: WebsiteSettings) {
  const title = settings.seoTitle || 'Mohamed Rasith – Full-Stack & Custom Website Developer';
  const description =
    settings.seoDescription ||
    'Hire Mohamed Rasith, a freelance full-stack & custom website developer in Chennai serving all of India. Fast, responsive business & e-commerce websites.';
  const keywords =
    settings.seoKeywords ||
    'Mohamed Rasith, full stack developer, website developer, custom website developer, freelance web developer Chennai, freelance website developer India';
  const siteName = settings.siteName || 'Mohamed Rasith';
  const location = settings.seoLocation || 'Chennai, India';
  const canonicalUrl = resolveCanonicalUrl(settings.seoCanonicalUrl);
  const canonicalOrigin = new URL(canonicalUrl).origin;
  const shareImage = resolveAbsoluteMediaUrl(settings.ownerPhotoUrl || settings.logoUrl, canonicalOrigin);

  document.title = title;

  setMetaTag('name', 'description', description);
  setMetaTag('name', 'keywords', keywords);
  setMetaTag('name', 'author', siteName);

  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:site_name', siteName);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  if (shareImage) setMetaTag('property', 'og:image', shareImage);

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  if (shareImage) setMetaTag('name', 'twitter:image', shareImage);

  let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);

  const iconSource = settings.faviconUrl || settings.logoUrl;
  if (iconSource) {
    let iconLink = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.setAttribute('rel', 'icon');
      document.head.appendChild(iconLink);
    }
    iconLink.setAttribute('href', iconSource);
  }

  const locality = location.split(',')[0]?.trim() || 'Chennai';
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: title,
        url: canonicalUrl,
        description,
      },
      {
        '@type': 'Person',
        name: siteName,
        jobTitle: 'Freelance Full-Stack & Custom Website Developer',
        url: canonicalUrl,
        ...(shareImage ? { image: shareImage } : {}),
        address: {
          '@type': 'PostalAddress',
          addressLocality: locality,
          addressCountry: 'IN',
        },
        areaServed: [
          { '@type': 'City', name: locality },
          { '@type': 'Country', name: 'India' },
        ],
        knowsAbout: keywords.split(',').map((k) => k.trim()).filter(Boolean),
      },
      {
        '@type': 'ProfessionalService',
        name: `${siteName} – Custom Website & Full-Stack Development`,
        url: canonicalUrl,
        description,
        areaServed: { '@type': 'Country', name: 'India' },
        address: {
          '@type': 'PostalAddress',
          addressLocality: locality,
          addressCountry: 'IN',
        },
        serviceType: [
          'Full Stack Web Development',
          'Custom Website Development',
          'Business Websites',
          'E-commerce Websites',
        ],
      },
    ],
  };

  let ldScript = document.getElementById('schema-jsonld') as HTMLScriptElement | null;
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'schema-jsonld';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify(structuredData);
}
