import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { MapPin, Calendar, Users, Mail, Trophy, Flag, CheckCircle, XCircle, Plus, ExternalLink, Award, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import TeamRegistrationForm from '../components/freedomclassic/TeamRegistrationForm';

const REGISTER_URL = 'https://events.golfstatus.com/event/12th-annual-freedom-classic-golf-tournament';
const SPONSORSHIP_EMAIL = 'mailto:khardin@mercyhouseatc.com,info@mercyhouseatc.com?subject=Freedom Classic Sponsorship Inquiry';
const BROCHURE_URL = 'https://media.base44.com/files/public/6983b4b00291b5dfd8507106/d382579c9_2026_golfflyer.pdf';

const PACKAGES_BASE = 'https://events.golfstatus.com/event/12th-annual-freedom-classic-golf-tournament/packages';
const PACKAGE_VIEW = '?view=sponsor&view=team&view=player';
const packageUrl = (id) => `${PACKAGES_BASE}/${id}${PACKAGE_VIEW}`;

const SPONSORSHIP_URLS = {
  platinum: packageUrl('1a446d66-d9d2-4148-bf98-3a673ac1557c'),
  diamond: packageUrl('1260245e-f80f-4a4e-91c1-4ab73aa66779'),
  gold: packageUrl('699b4738-9dc5-4ee9-aff6-b6a5f2333d74'),
  silver: packageUrl('44deb42d-56c8-41d1-a112-101f807d060e'),
  dualHole: packageUrl('485c27b3-d84b-4998-9d07-c09818ec6bd1'),
  singleHole: packageUrl('f1b495cc-37e3-4897-b3c1-f8952d2293f5'),
  // Add-on sponsorships — sponsor view only (no team/player views on these packages)
  nineteenthHole: 'https://events.golfstatus.com/event/12th-annual-freedom-classic-golf-tournament/packages/a548c169-85f7-44a6-b2bf-d544d2ece481?view=sponsor',
  beverage: 'https://events.golfstatus.com/event/12th-annual-freedom-classic-golf-tournament/packages/221bd684-994f-4d30-a17e-eb7af204fae7?view=sponsor'
};

/*
 * Shared click/hover motion for every sponsorship card. Not `mh-card-interactive`
 * because that is shadow-only and this page's cards carry per-tier border colors
 * that `mh-card` would overwrite; the 300ms/ease-standard curve is kept in sync
 * with the DS. The press is faster than the lift so the click feels immediate.
 */
const CARD_MOTION =
'transition-all duration-300 ease-standard hover:-translate-y-1.5 hover:shadow-2xl ' +
'active:translate-y-0 active:scale-[0.98] active:duration-100 cursor-pointer ' +
'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/60 focus-visible:ring-offset-2';

const Check = ({ included }) => included ?
<CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" /> :
<XCircle className="w-4 h-4 text-slate-300 flex-shrink-0" />;

const AddonItem = ({ label }) =>
<li className="flex items-start gap-2 text-slate-700 text-sm py-1">
    <Plus className="w-4 h-4 text-navy flex-shrink-0 mt-0.5" />
    {label}
  </li>;


export default function FreedomClassic() {
  const [sponsors, setSponsors] = useState([]);
  const [sponsorsLoading, setSponsorsLoading] = useState(true);
  const [sponsorCursor, setSponsorCursor] = useState(null);
  const [loadingMoreSponsors, setLoadingMoreSponsors] = useState(false);

  useEffect(() => {
    let cancelled = false;
    base44.entities.GolfSponsor.list({ sort: 'display_order', limit: 100 }).
    then((page) => {
      if (cancelled) return;
      setSponsors(page.items || []);
      setSponsorCursor(page.has_more ? page.next_cursor : null);
    }).
    catch((err) => console.error('Failed to load sponsors:', err)).
    finally(() => {if (!cancelled) setSponsorsLoading(false);});
    return () => {cancelled = true;};
  }, []);

  const loadMoreSponsors = async () => {
    if (!sponsorCursor || loadingMoreSponsors) return;
    setLoadingMoreSponsors(true);
    try {
      const page = await base44.entities.GolfSponsor.list({
        sort: 'display_order',
        limit: 100,
        cursor: sponsorCursor,
      });
      setSponsors((prev) => [...prev, ...(page.items || [])]);
      setSponsorCursor(page.has_more ? page.next_cursor : null);
    } catch (err) {
      console.error('Failed to load more sponsors:', err);
    } finally {
      setLoadingMoreSponsors(false);
    }
  };

  return (
    <div className="w-full bg-slate-100">

      {/* ── Hero ── */}
      <section className="relative overflow-hidden" style={{ minHeight: '62vh' }}>

        {/* Background photo */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://media.base44.com/images/public/6983b4b00291b5dfd8507106/d84ade956_herogolg.png"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover object-center scale-105" />
          
          {/* Warm amber/gold wash over entire image */}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(250,175,0,0.78) 0%, rgba(245,165,0,0.70) 50%, rgba(255,200,0,0.55) 75%, rgba(255,240,100,0.30) 100%)' }} />
          {/* Left-side dark gradient for text legibility */}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.18) 55%, transparent 100%)' }} />
          {/* Bottom fade to white */}
          <div className="absolute bottom-0 left-0 right-0 h-32" style={{ background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.95))' }} />
        </div>

        {/* Wave bottom */}
        <div className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none">
          <svg viewBox="0 0 1440 90" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" className="w-full" style={{ height: '70px', display: 'block' }}>
            <path d="M0,55 C360,95 720,15 1080,55 C1260,75 1380,35 1440,50 L1440,90 L0,90 Z" fill="white" opacity="0.5" />
            <path d="M0,65 C280,100 600,35 960,68 C1150,84 1320,45 1440,62 L1440,90 L0,90 Z" fill="white" />
          </svg>
        </div>

        {/* Main content */}
        <div className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 flex flex-col md:flex-row items-center md:items-stretch justify-between gap-10 py-14 pb-28">

          {/* ── LEFT: Mercy House logo + headline + CTAs ── */}
          <div className="flex flex-col items-center md:items-start gap-5 flex-1">
            {/* Freedom Golf Classic logo */}
             <img
              src="https://media.base44.com/images/public/6983b4b00291b5dfd8507106/fa14d3c30_mercy_house_freedom_golf_classic_transparent.png"
              alt="Mercy House Freedom Golf Classic"
              className="h-36 md:h-48 w-auto object-contain" />
            

            {/* Divider */}
            <div className="w-12 h-1 rounded-full bg-white opacity-70 self-start hidden md:block" />

            {/* Headline block */}
            <div className="text-center md:text-left">
              <p className="text-white/90 font-semibold text-sm uppercase tracking-widest mb-1">HELPING THOSE WHO NEED A MULLIGAN IN LIFE</p>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-white leading-[1.05] tracking-tight drop-shadow-lg">
                12th Annual<br />
                <span className="text-yellow-200">Freedom Classic</span>
              </h1>
              <p className="text-xl md:text-2xl font-bold text-white/90 mt-2 tracking-wide">Golf Tournament</p>
              <div className="flex flex-col sm:flex-row gap-1 mt-3 text-white/80 font-medium text-sm md:text-base">
                <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4 text-yellow-300" /> Monday, October 19, 2026</span>
                <span className="hidden sm:inline text-white/50">·</span>
                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-yellow-300" /> Madison, MS</span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 mt-2">
              <a href="#register" onClick={(e) => {e.preventDefault();document.getElementById('register')?.scrollIntoView({ behavior: 'smooth' });}}>
                <Button className="hover:bg-navy/90 font-bold px-8 py-5 text-base rounded-full shadow-2xl flex items-center gap-2 transition-transform hover:scale-105 bg-[#32639a] text-[hsl(var(--background))]">
                  <Users className="w-4 h-4" />
                  Register Your Team
                </Button>
              </a>
              <a href={SPONSORSHIP_EMAIL}>
                <Button className="hover:bg-white/30 backdrop-blur-sm border-2 border-white font-semibold px-8 py-5 text-base rounded-full flex items-center gap-2 transition-transform hover:scale-105 bg-[#32639a] text-[hsl(var(--background))]">
                  <Mail className="w-4 h-4" />
                  Sponsorship Inquiry
                </Button>
              </a>
              <a href="#sponsors" onClick={(e) => {e.preventDefault();document.getElementById('sponsors')?.scrollIntoView({ behavior: 'smooth' });}}>
                <Button className="hover:bg-gold/90 font-bold px-8 py-5 text-base rounded-full flex items-center gap-2 transition-transform hover:scale-105 text-[hsl(var(--background))] bg-[#9abfe8]">
                  <Award className="w-4 h-4" />
                  See Our Sponsors
                </Button>
              </a>
            </div>
          </div>

          {/* ── RIGHT: Presented by ── */}
          <div className="flex flex-col items-center justify-center gap-3 md:min-w-[220px] md:pl-8 md:border-l md:border-white/25">
            <p className="text-white/75 font-semibold text-xs uppercase tracking-[0.2em]">Presented by</p>
            <div className="rounded-2xl px-5 py-3" style={{ background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)' }}>
              <img
                src="https://media.base44.com/images/public/6983b4b00291b5dfd8507106/d820a2e7b_presentedbymachaik.png"
                alt="Mac Haik Ford Jackson"
                className="h-24 md:h-32 w-auto object-contain"
                style={{ filter: 'drop-shadow(0 1px 4px rgba(0,0,0,0.15))' }} />
            </div>
          </div>

        </div>
      </section>

      {/* ── Overview Strip ── */}
      <section className="bg-navy py-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-4">
          <div className="flex items-center gap-4 text-white text-center md:text-left flex-1">
            <Calendar className="w-10 h-10 md:w-12 md:h-12 flex-shrink-0 text-accent" />
            <div>
              <p className="text-xs uppercase tracking-widest font-bold text-slate-800">DATE</p>
              <p className="text-2xl md:text-3xl font-black text-[hsl(var(--background))]">Monday, October 19, 2026</p>
            </div>
          </div>
          <div className="hidden md:block w-px h-16 bg-white/20" />
          <div className="flex items-center gap-4 text-white text-center md:text-left flex-1">
            <Flag className="w-10 h-10 md:w-12 md:h-12 flex-shrink-0 text-secondary" />
            <div>
              <p className="text-xs uppercase tracking-widest font-bold text-slate-800">FORMAT</p>
              <p className="text-2xl md:text-3xl font-black text-[hsl(var(--background))]">Four Person Scramble</p>
            </div>
          </div>
          <div className="hidden md:block w-px h-16 bg-white/20" />
          <div className="flex items-center gap-4 text-white text-center md:text-left flex-1">
            <MapPin className="w-10 h-10 md:w-12 md:h-12 flex-shrink-0 text-destructive" />
            <div>
              <p className="text-xs uppercase tracking-widest font-bold text-slate-800">LOCATION</p>
              <p className="text-2xl md:text-3xl font-black text-[hsl(var(--background))]">Annandale & Reunion</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2026 Golf Classic Overview ── */}
      <section className="py-16 bg-slate-100">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12 text-slate-800">2026 Golf Classic</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {/* Schedule */}
            <div>
              <p className="font-bold text-lg mb-3 text-neutral-900">Monday, October 19, 2026</p>
              <div className="space-y-3 text-slate-700">
                <div>
                  <p className="font-semibold">Check-in</p>
                  <p className="text-slate-600 text-sm">10:00 AM CST</p>
                </div>
                <div>
                  <p className="font-semibold">Lunch</p>
                  <p className="text-slate-600 text-sm">10:30 AM CST</p>
                </div>
                <div>
                  <p className="font-semibold">Tee Time</p>
                  <p className="text-slate-600 text-sm">11:00 AM CST</p>
                </div>
              </div>
              <p className="text-xs mt-4 italic text-destructive">One round per course. Course selection is first come, first served.</p>
            </div>

            {/* Cost & Includes */}
            <div>
              <p className="text-3xl font-bold text-slate-800 mb-1"><sup className="text-xl">$</sup>1,000 per team</p>
              <p className="font-semibold text-slate-700 mb-3">What's Included:</p>
              <ul className="space-y-2">
                {[
                '4 Man Scramble at either Reunion Golf & Country Club or Annandale Golf Club',
                'Delicious Lunch',
                'Golf Swag',
                'Several Chances to Win Prizes'].
                map((item) =>
                <li key={item} className="flex items-start gap-2 text-slate-700 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                    {item}
                  </li>
                )}
              </ul>
            </div>

            {/* Mission */}
            <div>
              <p className="text-xl font-bold mb-3 text-[#a6bdd3]">Helping Those Who Need A Mulligan In Life.</p>
              <p className="text-slate-700 text-sm leading-relaxed mb-4">
                By participating in the Golf Classic, you are supporting the Mercy House ministry and giving hope to men and women who are seeking freedom from life controlling issues.
              </p>
              <p className="text-slate-700 font-semibold text-sm mb-4">Help us change lives by reaching our goal of $200,000.</p>
              <a href="#register" onClick={(e) => {e.preventDefault();document.getElementById('register')?.scrollIntoView({ behavior: 'smooth' });}}>
                <Button className="w-full hover:bg-gold/90 text-navy font-bold rounded-full flex items-center justify-center gap-2 py-5 bg-[hsl(var(--card))]">
                  <Users className="w-4 h-4" />
                  Register Now
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Team Registration ── */}
      <section id="register" className="py-16 bg-slate-50 scroll-mt-20">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-8">
            <Users className="w-12 h-12 text-gold mx-auto mb-3" />
            <h2 className="text-3xl md:text-4xl font-bold text-navy mb-2">Register Your Team</h2>
            <p className="text-slate-600 text-lg">
              Sign up your four-person scramble team below — we'll pre-fill your details if you're logged in. Then finalize your $1,000 entry on GolfStatus.
            </p>
          </div>
          <TeamRegistrationForm />
        </div>
      </section>

      {/* ── Venue ── */}
      <section className="py-10 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="bg-white rounded-2xl shadow p-8 flex flex-col md:flex-row gap-8 items-start">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-5 h-5 text-navy" />
                <p className="font-bold text-xl text-slate-800">Annandale Golf Club</p>
              </div>
              <p className="text-slate-800 font-medium">100 Annandale Golf Club Drive<br />Madison, MS 39110</p>
              <a href="https://maps.google.com/?q=100+Annandale+Golf+Club+Drive+Madison+MS+39110" target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-sm font-semibold hover:underline text-foreground">Get Directions →</a>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-5 h-5 text-navy" />
                <p className="font-bold text-xl text-slate-800">Reunion Golf &amp; Country Club</p>
              </div>
              <p className="text-slate-800 font-medium">150 Greensward Dr<br />Madison, MS 39110</p>
              <a href="https://maps.google.com/?q=150+Greensward+Dr+Madison+MS+39110" target="_blank" rel="noopener noreferrer" className="inline-block mt-2 text-sm font-semibold hover:underline text-foreground">Get Directions →</a>
            </div>
            <div className="flex-1">
              <p className="font-bold mb-3 text-slate-800 text-xl">Questions?</p>
              <a href="tel:6015869870" className="flex items-center gap-2 font-bold text-slate-800 hover:underline mb-1">
                <Phone className="w-4 h-4" /> (601) 586-9870
              </a>
              <a href="tel:6012138536" className="flex items-center gap-2 font-bold text-slate-800 hover:underline mb-2">
                <Phone className="w-4 h-4" /> (601) 213-8536
              </a>
              <a href="mailto:info@mercyhouseatc.com" className="block text-sm font-semibold hover:underline text-slate-800">info@mercyhouseatc.com</a>
              <a href="mailto:mmilliman@mercyhouseatc.com" className="block mt-1 text-sm font-semibold hover:underline text-slate-800">mmilliman@mercyhouseatc.com</a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Sponsorship Levels ── */}
      <section className="py-16 bg-slate-100">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-3 text-slate-800">Become a Sponsor!</h2>
          <p className="text-center text-slate-600 mb-10 text-base">Help us with our $200K goal for our women and children center.</p>

          {/* Top row: Platinum + Diamond */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Platinum */}
            <a
              href={SPONSORSHIP_URLS.platinum}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Become a Platinum Sponsor — $10,000"
              className={`${CARD_MOTION} group rounded-2xl overflow-hidden shadow-lg border border-slate-200 flex flex-col`}>
              <div className="bg-muted-foreground text-white text-center py-4">
                <p className="font-black text-2xl tracking-widest">PLATINUM SPONSOR</p>
                <p className="text-4xl font-black mt-1">$10,000</p>
              </div>
              <div className="bg-white p-6 flex-1 flex flex-col">
                <ul className="space-y-2">
                  {[
                  'Advertised on main banner, local radio stations (96.3 & 101.7), & golf towels',
                  'Premier logo recognition on all golf carts',
                  'Framed plaque and recognition at event',
                  '3 golf teams & 8 hole sponsorships',
                  '4 exclusive feather banners — 2 at each course'].
                  map((item) =>
                  <li key={item} className="flex items-start gap-2 text-slate-700 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />{item}
                    </li>
                  )}
                </ul>
                <p className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-sm font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select This Sponsorship <ExternalLink className="w-4 h-4" />
                </p>
              </div>
            </a>

            {/* Diamond */}
            <a
              href={SPONSORSHIP_URLS.diamond}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Become a Diamond Sponsor — $5,000"
              className={`${CARD_MOTION} group rounded-2xl overflow-hidden shadow-lg border border-blue-300 flex flex-col`}>
              <div className="bg-primary text-white text-center py-4">
                <p className="font-black text-2xl tracking-widest text-[#9e9494]">DIAMOND SPONSOR</p>
                <p className="text-4xl font-black mt-1 text-[#aca5a5]">$5,000</p>
              </div>
              <div className="bg-white p-6 flex-1 flex flex-col">
                <ul className="space-y-2">
                  {[
                  'Advertised on main banner, local radio stations (96.3 & 98.1), and golf towels',
                  'Premier logo recognition on all golf carts',
                  'Framed plaque and recognition at event',
                  '2 golf teams & 4 hole sponsorships',
                  '2 exclusive feather banners — 1 at each course'].
                  map((item) =>
                  <li key={item} className="flex items-start gap-2 text-slate-700 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />{item}
                    </li>
                  )}
                </ul>
                <p className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-sm font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select This Sponsorship <ExternalLink className="w-4 h-4" />
                </p>
              </div>
            </a>
          </div>

          {/* Bottom row: Gold + Silver */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            {/* Gold */}
            <a
              href={SPONSORSHIP_URLS.gold}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Become a Gold Sponsor — $3,000"
              className={`${CARD_MOTION} group rounded-2xl overflow-hidden shadow-lg border border-yellow-300 flex flex-col`}>
              <div className="bg-accent text-navy text-center py-4">
                <p className="font-black text-2xl tracking-widest">GOLD SPONSOR</p>
                <p className="text-4xl font-black mt-1">$3,000</p>
              </div>
              <div className="bg-white p-6 flex-1 flex flex-col">
                <ul className="space-y-2">
                  {[
                  'Advertised on main banner, golf towels distributed to participants, and social media',
                  'Presentation of framed plaque recognition',
                  '1 golf team & 2 hole sponsorships'].
                  map((item) =>
                  <li key={item} className="flex items-start gap-2 text-slate-700 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />{item}
                    </li>
                  )}
                </ul>
                <p className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-sm font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select This Sponsorship <ExternalLink className="w-4 h-4" />
                </p>
              </div>
            </a>

            {/* Silver */}
            <a
              href={SPONSORSHIP_URLS.silver}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Become a Silver Sponsor — $2,000"
              className={`${CARD_MOTION} group rounded-2xl overflow-hidden shadow-lg border border-slate-200 flex flex-col`}>
              <div className="bg-muted-foreground text-white text-center py-4">
                <p className="font-black text-2xl tracking-widest">SILVER SPONSOR</p>
                <p className="text-4xl font-black mt-1">$2,000</p>
              </div>
              <div className="bg-white p-6 flex-1 flex flex-col">
                <ul className="space-y-2">
                  {[
                  'Advertised on main banner',
                  '1 golf team and 1 hole sponsorship'].
                  map((item) =>
                  <li key={item} className="flex items-start gap-2 text-slate-700 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />{item}
                    </li>
                  )}
                </ul>
                <p className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-sm font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select This Sponsorship <ExternalLink className="w-4 h-4" />
                </p>
              </div>
            </a>
          </div>

          {/* Add-on Sponsorships: 19th Hole Food + Beverage */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* 19th Hole Food Sponsor */}
            <a
              href={SPONSORSHIP_URLS.nineteenthHole}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Become a 19th Hole Food Sponsor — $3,000"
              className={`${CARD_MOTION} group rounded-2xl overflow-hidden shadow-lg border border-slate-200 flex flex-col`}>
              <div className="bg-primary text-white text-center py-4">
                <p className="font-black text-2xl tracking-widest">19TH HOLE FOOD SPONSOR</p>
                <p className="text-4xl font-black mt-1">$3,000</p>
                <p className="text-sm font-semibold text-white/80 mt-1">5 Available</p>
              </div>
              <div className="bg-white p-6 flex-1 flex flex-col">
                <ul className="space-y-2">
                  {[
                  'Recognition on main banner',
                  'Logo on golf towels',
                  'Social media recognition',
                  'Branding at food and after party areas'].
                  map((item) =>
                  <li key={item} className="flex items-start gap-2 text-slate-700 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />{item}
                    </li>
                  )}
                </ul>
                <p className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-sm font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select This Sponsorship <ExternalLink className="w-4 h-4" />
                </p>
              </div>
            </a>

            {/* Beverage Sponsor */}
            <a
              href={SPONSORSHIP_URLS.beverage}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Become a Beverage Sponsor — $2,000"
              className={`${CARD_MOTION} group rounded-2xl overflow-hidden shadow-lg border border-slate-200 flex flex-col`}>
              <div className="bg-secondary text-navy text-center py-4">
                <p className="font-black text-2xl tracking-widest">BEVERAGE SPONSOR</p>
                <p className="text-4xl font-black mt-1">$2,000</p>
                <p className="text-sm font-semibold text-navy/70 mt-1">5 Available</p>
              </div>
              <div className="bg-white p-6 flex-1 flex flex-col">
                <ul className="space-y-2">
                  {[
                  'Recognition on main banner',
                  'Branding at refreshment areas'].
                  map((item) =>
                  <li key={item} className="flex items-start gap-2 text-slate-700 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />{item}
                    </li>
                  )}
                </ul>
                <p className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-sm font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select This Sponsorship <ExternalLink className="w-4 h-4" />
                </p>
              </div>
            </a>
          </div>

          {/* Hole Sponsorships */}
          <div className="bg-slate-50 rounded-2xl p-8 mb-8 border border-slate-200">
            <h3 className="text-2xl font-bold text-slate-800 mb-4 text-center">Hole Sponsorships</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto">
              <a
                href={SPONSORSHIP_URLS.singleHole}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sponsor a Single Hole — $150"
                className={`${CARD_MOTION} group block text-center bg-white rounded-xl p-5 shadow-sm border border-slate-100`}>
                <p className="text-3xl font-black text-[hsl(var(--foreground))]">$150</p>
                <p className="text-slate-600 font-semibold mt-1">Single Hole</p>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select <ExternalLink className="w-3.5 h-3.5" />
                </p>
              </a>
              <a
                href={SPONSORSHIP_URLS.dualHole}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sponsor a Dual Hole — $300"
                className={`${CARD_MOTION} group block text-center bg-white rounded-xl p-5 shadow-sm border border-slate-100`}>
                <p className="text-3xl font-black text-[hsl(var(--foreground))]">$300</p>
                <p className="text-slate-600 font-semibold mt-1">Dual Hole</p>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold text-navy group-hover:gap-2.5 transition-all">
                  Select <ExternalLink className="w-3.5 h-3.5" />
                </p>
              </a>
            </div>
          </div>

          {/* Mail info + CTAs */}
          <div className="bg-navy text-white rounded-2xl p-6 mb-8 text-sm text-center">
            <p className="font-semibold mb-1 text-[#abbdd8] text-xl">Mail Entries to: MHATC Golf Tournament</p>
            <p className="text-xl text-gray-300">PO Box 266, Georgetown, MS 39078</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="#register" onClick={(e) => {e.preventDefault();document.getElementById('register')?.scrollIntoView({ behavior: 'smooth' });}}>
              <Button className="hover:bg-gold/90 text-navy font-bold px-12 py-5 text-lg rounded-full flex items-center gap-2 shadow-lg bg-[hsl(var(--background))]">
                <Users className="w-5 h-5" />
                Register Now
              </Button>
            </a>
            <a href={BROCHURE_URL} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="border-2 border-slate-600 hover:bg-slate-100 px-12 py-5 text-lg rounded-full font-semibold text-[hsl(var(--foreground))]">
                📄 Download Brochure
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* ── Sponsors ── */}
      <section id="sponsors" className="py-16 bg-slate-100 scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <p className="mh-eyebrow mb-2">12th Annual Freedom Classic</p>
            <h2 className="text-3xl md:text-4xl font-bold text-navy tracking-wide">Thanks To Our Sponsors</h2>
            <p className="text-slate-600 mt-3 max-w-2xl mx-auto">
              We are grateful for the businesses and partners who make the Freedom Classic possible.
            </p>
          </div>

          {sponsorsLoading ?
          <div className="flex items-center justify-center py-16 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-navy" />
            </div> :
          sponsors.length === 0 ?
          <div className="mh-card text-center py-12 text-slate-500 italic">
              Sponsor logos coming soon.
            </div> :

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {sponsors.map((sponsor) => {
              const tile =
              <span
                className={`flex h-full min-h-[140px] items-center justify-center p-6 rounded-xl ${
                sponsor.dark_background ? 'bg-navy-deep' : 'bg-white'}`
                }>
                    <img
                  src={sponsor.logo_url}
                  alt={sponsor.name}
                  loading="lazy"
                  className="max-h-20 w-auto object-contain transition-transform duration-300 group-hover:scale-105" />
                
                  </span>;

              const cardClass =
              'group mh-card mh-card-interactive flex items-stretch justify-center focus-visible:ring-gold/60';
              return sponsor.website_url ?
              <a
                key={sponsor.id}
                href={sponsor.website_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${sponsor.name}`}
                className={cardClass}>
                    {tile}
                  </a> :

              <div key={sponsor.id} className={cardClass}>{tile}</div>;

            })}
            </div>
          }

          {sponsorCursor && (
            <div className="text-center mt-8">
              <button
                type="button"
                onClick={loadMoreSponsors}
                disabled={loadingMoreSponsors}
                className="inline-flex items-center gap-2 bg-navy text-white font-semibold px-6 py-3 rounded-md hover:bg-navy/90 transition-colors disabled:opacity-60"
              >
                {loadingMoreSponsors ? 'Loading…' : 'Load more sponsors'}
              </button>
            </div>
          )}

          <p className="text-center text-slate-600 text-sm mt-8 italic">
            More sponsors to be announced —{' '}
            <a href="mailto:mmilliman@mercyhouseatc.com,info@mercyhouseatc.com?subject=Freedom Classic Sponsorship" className="underline hover:text-navy">
              contact us to become a sponsor
            </a>.
          </p>
        </div>
      </section>

      {/* ── Live Leaderboard ── */}
      <section className="py-16 bg-navy">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-3">
              <Award className="w-7 h-7 text-destructive" />
              <h2 className="text-3xl font-bold text-slate-800">Live Leaderboard</h2>
            </div>
            <p className="mb-6 text-slate-800">Follow the action in real time on tournament day.</p>
            <a href="https://events.golfstatus.com/event/12th-annual-freedom-classic-golf-tournament/leaderboards" target="_blank" rel="noopener noreferrer">
              <Button className="hover:bg-gold/90 font-bold px-8 py-4 text-lg mb-6 bg-white text-slate-800">
                <ExternalLink className="mr-2 w-5 h-5" />
                Open Live Scores
              </Button>
            </a>
          </div>
          <div className="rounded-2xl overflow-hidden shadow-2xl border border-slate-700">
            <iframe
              src="https://events.golfstatus.com/event/12th-annual-freedom-classic-golf-tournament/leaderboards"
              title="Freedom Classic Live Leaderboard"
              className="w-full"
              style={{ height: '600px', border: 'none' }}
              allowFullScreen />
          </div>
          <p className="text-center text-slate-300 text-xs mt-3">If the leaderboard doesn't load above, use the "Open Live Scores" button.</p>
        </div>
      </section>

      {/* ── Mission Banner ── */}
      <section className="py-14 bg-slate-100">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4 text-[#93abc2]">Play Golf. Change Lives.</h2>
          <p className="text-lg text-slate-700 leading-relaxed mb-8">Every swing you take supports men and women finding freedom from life controlling issues. 100% of individual donations go directly to Mercy House's faith-based recovery mission.

          </p>
          <a href="https://mercyhouseatc.com/donate-today" target="_blank" rel="noopener noreferrer">
            <Button className="hover:bg-gold/90 font-bold px-8 py-4 text-lg bg-[hsl(var(--card))] text-[hsl(var(--foreground))]">
              Support the Mission
            </Button>
          </a>
        </div>
      </section>

    </div>);

}