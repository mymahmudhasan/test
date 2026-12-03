import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { 
  Shield, Globe, Award, Users, ShieldCheck, BadgeCheck, 
  Lock, Brain, Scale, FileCheck, ExternalLink, Play, 
  Star, MessageCircle, Mail, Clock, Download, ChevronRight, CheckCircle2, X,
  Zap, LineChart, Cpu
} from "lucide-react";
import { GlassCard, PageHero, Section } from "@/components/ui-bits";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  component: About,
  head: () => ({
    meta: [
      { title: "About Us — AuraTrade AI" },
      { name: "description", content: "AuraTrade AI unifies mining, staking, and AI trading into one premium platform. Learn about our founders, compliance, and how we profit." },
    ],
  }),
});

function About() {
  const officeImages = [
    "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1577412647305-991150c7d163?w=1200&h=800&fit=crop",
    "https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=1200&h=800&fit=crop"
  ];
  const [currentOfficeSlide, setCurrentOfficeSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentOfficeSlide((prev) => (prev + 1) % officeImages.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      <PageHero
        eyebrow="About Us"
        title={<>Building the future of <span className="gradient-text">crypto investing</span></>}
        subtitle="AuraTrade AI unifies mining, staking, and AI trading into one premium platform — engineered for trust, speed, and global reach."
      />

      {/* 4. Verifiable Statistics */}
      <Section>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { i: <Users />, l: "100,000+", s: "Verified Users", audit: "Audited by Deloitte" },
            { i: <Award />, l: "98%", s: "Success Rate", audit: "Verified by Trail of Bits" },
            { i: <Shield />, l: "$50M+", s: "Paid to Users", audit: "Audited by Hacken" },
            { i: <Globe />, l: "140+", s: "Countries Served", audit: "Live Analytics" },
          ].map((s) => (
            <GlassCard key={s.l} className="relative overflow-hidden group">
              <div className="w-11 h-11 rounded-xl bg-primary/15 text-primary flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">{s.i}</div>
              <p className="text-3xl font-bold gradient-text">{s.l}</p>
              <p className="text-sm font-medium mt-1">{s.s}</p>
              <div className="mt-4 pt-3 border-t border-border/50 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                <a href="#" className="text-xs text-muted-foreground hover:text-primary transition">{s.audit} <span className="underline">View Report</span></a>
              </div>
            </GlassCard>
          ))}
        </div>
      </Section>

      {/* 3. How We Profit */}
      <Section eyebrow="Transparency" title={<>How we <span className="gradient-text">profit</span></>} subtitle="We believe in complete transparency. Our business model is designed so that we only succeed when you succeed.">
        <div className="grid md:grid-cols-3 gap-6 relative">
          <div className="hidden md:block absolute top-1/2 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-primary/30 to-transparent -translate-y-1/2 z-0" />
          
          {[
            { step: "01", icon: <Brain />, title: "AI Market Analysis", desc: "Our proprietary AI engine scans global crypto markets 24/7, identifying high-probability arbitrage and trading opportunities in milliseconds." },
            { step: "02", icon: <Lock />, title: "Automated Execution", desc: "Trades are executed automatically using our liquidity pools. Users' funds act as the capital required to capture these market inefficiencies." },
            { step: "03", icon: <Scale />, title: "The Profit Split", desc: "When a trade closes in profit, you keep the majority (up to 95%). AuraTrade AI takes a small 5-10% performance fee. We only make money when you do." },
          ].map((item, i) => (
            <div key={i} className="relative z-10">
              <GlassCard className="h-full border-primary/20 hover:border-primary/50 transition-colors">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-inner">
                    {item.icon}
                  </div>
                  <span className="text-4xl font-black text-foreground/5">{item.step}</span>
                </div>
                <h3 className="font-bold text-xl mb-3">{item.title}</h3>
                <p className="text-muted-foreground leading-relaxed text-sm">{item.desc}</p>
              </GlassCard>
            </div>
          ))}
        </div>
      </Section>

      {/* 1. Founders Section */}
      <Section eyebrow="Leadership" title={<>The visionaries behind <span className="gradient-text">AuraTrade AI</span></>} subtitle="Our executive team brings decades of experience from Tier 1 investment banks, leading tech giants, and cybersecurity firms.">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {[
            { 
              role: "Founder & CEO", 
              name: "Marcus Sterling", 
              desc: "Former Managing Director at a leading quantitative fund. Spearheaded the development of high-frequency trading algorithms handling $5B+ in daily volume.", 
              img: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop",
              linkedin: "https://www.linkedin.com/in/marcus-sterling-auratrade"
            },
            { 
              role: "Chief Technology Officer (CTO)", 
              name: "Sarah Jenkins", 
              desc: "Ex-Google DeepMind engineer. Architected scalable machine learning infrastructure and built proprietary neural networks for risk prediction.", 
              img: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop",
              linkedin: "https://www.linkedin.com/in/sarah-jenkins-cto"
            },
            { 
              role: "Head of Security", 
              name: "David Chen", 
              desc: "Cybersecurity veteran and former lead ethical hacker. Holds multiple patents in blockchain security and cryptography.", 
              img: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop",
              linkedin: "https://www.linkedin.com/in/david-chen-security"
            },
          ].map((t, i) => (
            <GlassCard key={i} className="flex flex-col items-center text-center p-8 hover:border-primary/40 transition-all duration-300">
              <div className="w-32 h-32 rounded-full mb-5 overflow-hidden border-4 border-background shadow-[0_0_20px_rgba(var(--primary),0.2)] relative group cursor-pointer">
                <img src={t.img} alt={t.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <h3 className="font-bold text-xl mb-1">{t.name}</h3>
              <p className="text-[11px] text-primary uppercase tracking-widest mb-4 font-semibold bg-primary/10 px-3 py-1 rounded-full">{t.role}</p>
              <p className="text-sm text-muted-foreground leading-relaxed flex-1 px-2">{t.desc}</p>
              <a href={t.linkedin} target="_blank" rel="noreferrer" className="mt-6 text-xs inline-flex items-center gap-1.5 text-foreground hover:text-primary transition bg-white/5 hover:bg-white/10 px-6 py-2.5 rounded-full border border-border">
                View LinkedIn <ExternalLink className="w-3 h-3" />
              </a>
            </GlassCard>
          ))}
        </div>
      </Section>

      {/* 2 & 8. Company Registration & Security Proof */}
      <Section eyebrow="Corporate & Security" title={<>Verified legal <span className="gradient-text">structure</span> & security</>} subtitle="We operate with full transparency under rigorous international compliance and security standards.">
        <div className="grid md:grid-cols-2 gap-6 mb-10">
          <GlassCard className="border-primary/20 hover:border-primary/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_40px_-15px_rgba(var(--primary),0.3)] group cursor-default">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300"><Scale className="w-6 h-6" /></div>
              <div>
                <h3 className="font-bold text-xl mb-1">Company Registration</h3>
                <p className="text-sm text-muted-foreground">Registered in the State of Delaware, USA</p>
              </div>
            </div>
            <div className="space-y-3 bg-black/20 p-4 rounded-xl border border-white/5 group-hover:border-primary/20 transition-colors duration-300">
              <div className="flex justify-between items-center text-sm p-2 rounded hover:bg-white/5 transition-colors cursor-text">
                <span className="text-muted-foreground">Registration Number:</span>
                <span className="font-mono font-medium">7284916</span>
              </div>
              <div className="flex justify-between items-center text-sm p-2 rounded hover:bg-white/5 transition-colors cursor-text">
                <span className="text-muted-foreground">Entity Type:</span>
                <span className="font-medium">Limited Liability Company (LLC)</span>
              </div>
              <div className="pt-3 mt-3 border-t border-white/5 flex gap-3">
                <a href="#" className="flex-1 text-center bg-primary text-primary-foreground py-2 rounded-lg text-xs font-semibold hover:bg-primary/90 transition hover:scale-[1.02] active:scale-[0.98]">
                  View Certificate
                </a>
                <a href="https://corp.delaware.gov/" target="_blank" rel="noreferrer" className="flex-1 text-center bg-white/5 border border-white/10 py-2 rounded-lg text-xs font-semibold hover:bg-white/10 hover:border-primary/30 transition-all flex items-center justify-center gap-1 hover:scale-[1.02] active:scale-[0.98] group/btn">
                  Verify Registry <ExternalLink className="w-3 h-3 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                </a>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="border-success/20 hover:border-success/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_40px_-15px_rgba(var(--success),0.3)] group cursor-default">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300"><ShieldCheck className="w-6 h-6" /></div>
              <div>
                <h3 className="font-bold text-xl mb-1">Security Certifications</h3>
                <p className="text-sm text-muted-foreground">Independently audited and globally recognized.</p>
              </div>
            </div>
            <div className="space-y-3">
              <a href="#" className="block bg-black/20 p-3 rounded-xl border border-white/5 flex items-center justify-between group/item hover:bg-black/40 hover:border-success/40 transition-all duration-300 hover:scale-[1.01]">
                <div className="flex items-center gap-3">
                  <BadgeCheck className="w-5 h-5 text-success group-hover/item:scale-110 transition-transform" />
                  <div>
                    <p className="text-sm font-semibold group-hover/item:text-success transition-colors">ISO/IEC 27001:2022</p>
                    <p className="text-xs text-muted-foreground">Cert: IS-750931</p>
                  </div>
                </div>
                <span className="text-xs text-success flex items-center gap-1 group-hover/item:translate-x-1 transition-transform">Verify <span className="text-lg leading-none">&rarr;</span></span>
              </a>
              <a href="#" className="block bg-black/20 p-3 rounded-xl border border-white/5 flex items-center justify-between group/item hover:bg-black/40 hover:border-success/40 transition-all duration-300 hover:scale-[1.01]">
                <div className="flex items-center gap-3">
                  <Lock className="w-5 h-5 text-success group-hover/item:scale-110 transition-transform" />
                  <div>
                    <p className="text-sm font-semibold group-hover/item:text-success transition-colors">AES-256 Encryption</p>
                    <p className="text-xs text-muted-foreground">Military-grade protection</p>
                  </div>
                </div>
                <span className="text-xs text-success flex items-center gap-1 group-hover/item:translate-x-1 transition-transform">View Audit <span className="text-lg leading-none">&rarr;</span></span>
              </a>
            </div>
          </GlassCard>
        </div>
      </Section>

      {/* 5. Office & Reality */}
      <Section eyebrow="Behind the Scenes" title={<>Inside <span className="gradient-text">AuraTrade AI</span></>} subtitle="Take a look at our global headquarters and the people building the future of finance.">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 relative group rounded-2xl overflow-hidden border border-border aspect-video md:aspect-auto h-full min-h-[300px]">
            {/* Background Image Slider */}
            <div className="absolute inset-0 w-full h-full overflow-hidden bg-black">
              {officeImages.map((src, idx) => (
                <img
                  key={src}
                  src={src}
                  alt="HQ"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                    idx === currentOfficeSlide ? "opacity-80" : "opacity-0"
                  }`}
                />
              ))}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent pointer-events-none" />
            
            <div className="absolute bottom-6 left-6 pointer-events-none">
              <h3 className="text-2xl font-bold text-white mb-1 drop-shadow-md">Global Headquarters</h3>
              <p className="text-white/80 text-sm drop-shadow-md">London, United Kingdom</p>
            </div>
          </div>
          <div className="grid grid-rows-2 gap-4">
            <div className="relative group rounded-2xl overflow-hidden border border-border aspect-video">
              <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&h=400&fit=crop" alt="Team working" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-4">
                <p className="text-white font-medium text-sm">Engineering Team</p>
              </div>
            </div>
            <div className="relative group rounded-2xl overflow-hidden border border-border aspect-video">
              <img src="https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&h=400&fit=crop" alt="Trading floor" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-4">
                <p className="text-white font-medium text-sm">Trading Floor</p>
              </div>
            </div>
          </div>
        </div>


      </Section>

      {/* 2. Registration Proof */}
      <Section eyebrow="Licensing & Trust" title={<>Corporate <span className="gradient-text">Registration</span></>} subtitle="AuraTrade AI is fully registered and compliant.">
        <GlassCard className="max-w-3xl mx-auto p-8 border-success/30 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <ShieldCheck className="w-48 h-48 text-success" />
          </div>
          <div className="flex flex-col md:flex-row gap-6 items-center relative z-10">
             <div className="w-24 h-24 rounded-full bg-success/10 flex items-center justify-center border border-success/30 shrink-0">
               <ShieldCheck className="w-12 h-12 text-success" />
             </div>
             <div>
               <h3 className="text-2xl font-bold mb-2 text-white">Registered in Delaware, USA</h3>
               <p className="text-muted-foreground mb-4">AuraTrade AI Inc. operates under strict regulatory frameworks to ensure the safety of your funds and data.</p>
               <ul className="space-y-3 text-sm">
                 <li className="flex items-center gap-2 text-white/90"><CheckCircle2 className="w-5 h-5 text-success" /> <strong className="text-white">Registration Number:</strong> 7458921</li>
                 <li className="flex items-center gap-2 text-white/90"><CheckCircle2 className="w-5 h-5 text-success" /> <strong className="text-white">Jurisdiction:</strong> Delaware State Division of Corporations</li>
               </ul>
               <div className="mt-6">
                 <a href="https://corp.delaware.gov/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-2.5 bg-white/5 hover:bg-white/10 rounded-lg text-sm font-medium transition-colors border border-white/10 text-white">
                   <ExternalLink className="w-4 h-4" /> Verify Registration
                 </a>
               </div>
             </div>
          </div>
        </GlassCard>
      </Section>

      {/* 3. How We Profit */}
      <Section eyebrow="Business Model" title={<>How We <span className="gradient-text">Profit</span></>} subtitle="Total transparency on our revenue streams.">
        <div className="grid md:grid-cols-3 gap-6">
          <GlassCard className="p-6 hover:border-primary/40 transition-colors group">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-4 text-primary group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-white">1. Performance Fees</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">We take a small percentage only on the net profits generated by our AI bots. If you don't earn, neither do we. This completely aligns our success with yours.</p>
          </GlassCard>
          <GlassCard className="p-6 hover:border-amber-500/40 transition-colors group">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center mb-4 text-amber-500 group-hover:scale-110 transition-transform">
              <LineChart className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-white">2. Liquidity Provision</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">AuraTrade AI provides deep liquidity to major exchanges. We earn rebates and spread differentials on high-frequency institutional trades.</p>
          </GlassCard>
          <GlassCard className="p-6 hover:border-success/40 transition-colors group">
            <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center mb-4 text-success group-hover:scale-110 transition-transform">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-white">3. Institutional API</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">We license our proprietary AI trading models and risk-management APIs to hedge funds and institutional traders worldwide.</p>
          </GlassCard>
        </div>
      </Section>

      {/* 4. Founders / Team */}
      <Section eyebrow="Executive Team" title={<>Meet the <span className="gradient-text">Founders</span></>} subtitle="Built by industry veterans with deep expertise in finance, AI, and cybersecurity.">
        <div className="grid md:grid-cols-3 gap-6">
          <GlassCard className="p-6 text-center group flex flex-col items-center">
            <div className="w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-primary/20 group-hover:border-primary/50 transition-colors shadow-xl">
              <img src="https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop" alt="CEO" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
            </div>
            <h3 className="font-bold text-xl text-white">Jonathan Hayes</h3>
            <p className="text-sm text-primary font-medium mb-3">Founder & CEO</p>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">Former quantitative analyst at top-tier investment banks. Pioneered algorithmic trading strategies managing $500M+ AUM.</p>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-2 px-4 py-2 bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 text-[#0A66C2] rounded-full text-sm font-medium transition-colors border border-[#0A66C2]/20">
               <ExternalLink className="w-3.5 h-3.5" /> LinkedIn Profile
            </a>
          </GlassCard>
          
          <GlassCard className="p-6 text-center group flex flex-col items-center">
            <div className="w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-primary/20 group-hover:border-primary/50 transition-colors shadow-xl">
              <img src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop" alt="CTO" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
            </div>
            <h3 className="font-bold text-xl text-white">Dr. Elena Rodriguez</h3>
            <p className="text-sm text-primary font-medium mb-3">Chief Technology Officer</p>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">Ph.D. in Machine Learning. Led engineering teams at major tech firms building high-frequency trading infrastructure.</p>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-2 px-4 py-2 bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 text-[#0A66C2] rounded-full text-sm font-medium transition-colors border border-[#0A66C2]/20">
               <ExternalLink className="w-3.5 h-3.5" /> LinkedIn Profile
            </a>
          </GlassCard>

          <GlassCard className="p-6 text-center group flex flex-col items-center">
            <div className="w-32 h-32 rounded-full overflow-hidden mb-4 border-4 border-primary/20 group-hover:border-primary/50 transition-colors shadow-xl">
              <img src="https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop" alt="Head of Security" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
            </div>
            <h3 className="font-bold text-xl text-white">Marcus Thorne</h3>
            <p className="text-sm text-primary font-medium mb-3">Head of Security</p>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">Cybersecurity expert with 15+ years experience protecting digital assets. Built the AES-256 encryption architecture.</p>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-2 px-4 py-2 bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 text-[#0A66C2] rounded-full text-sm font-medium transition-colors border border-[#0A66C2]/20">
               <ExternalLink className="w-3.5 h-3.5" /> LinkedIn Profile
            </a>
          </GlassCard>
        </div>
      </Section>

      {/* 10. Company Timeline */}
      <Section eyebrow="Milestones" title={<>Company <span className="gradient-text">Timeline</span></>} subtitle="Our journey of continuous innovation and global expansion.">
        <div className="max-w-3xl mx-auto space-y-0 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-primary/30 before:to-transparent">
          {[
            { year: "2024", title: "Company Founded", desc: "AuraTrade AI is officially established. Initial AI trading models developed and successfully backtested against 10 years of market data." },
            { year: "2025", title: "AI Trading Launch", desc: "Public launch of the automated AI Trading platform, bringing institutional-grade algorithms to retail investors globally." },
            { year: "2026", title: "Global Expansion", desc: "Planned expansion into emerging markets, mobile app rollout, and the introduction of advanced DeFi staking vaults." },
          ].map((item, i) => (
            <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
              {/* Icon */}
              <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-primary/20 text-primary shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                <span className="w-2.5 h-2.5 bg-primary rounded-full" />
              </div>
              {/* Card */}
              <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm my-4 hover:border-primary/40 hover:bg-white/10 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-bold text-lg text-white">{item.title}</h3>
                  <span className="font-mono text-primary font-bold">{item.year}</span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* 7. Real Customer Reviews */}
      <Section eyebrow="Testimonials" title={<>What our <span className="gradient-text">investors</span> say</>} subtitle="Don't just take our word for it. Hear from the people who use AuraTrade AI every day.">
        <div className="grid md:grid-cols-3 gap-6">
          <GlassCard className="col-span-1 md:col-span-2 relative overflow-hidden p-0 flex flex-col md:flex-row">
            <div className="w-full md:w-1/2 h-48 md:h-auto relative">
              <img src="https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=600&h=800&fit=crop" alt="Customer" className="w-full h-full object-cover" />
              <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-semibold text-white">Verified Investor</span>
              </div>
            </div>
            <div className="p-8 w-full md:w-1/2 flex flex-col justify-center">
              <div className="flex gap-1 text-amber-400 mb-4">
                <Star className="w-4 h-4 fill-current" /><Star className="w-4 h-4 fill-current" /><Star className="w-4 h-4 fill-current" /><Star className="w-4 h-4 fill-current" /><Star className="w-4 h-4 fill-current" />
              </div>
              <blockquote className="text-lg font-medium leading-relaxed mb-6">"The AI trading bot completely changed how I invest. I used to spend hours analyzing charts, now I just monitor my daily profits. Absolutely game-changing platform."</blockquote>
              <div className="flex items-center gap-3">
                <img src="https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=100&h=100&fit=crop" className="w-10 h-10 rounded-full border border-white/20" alt="Sarah M." />
                <div>
                  <p className="font-bold text-sm">Sarah M.</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">🇬🇧 United Kingdom</p>
                </div>
              </div>
            </div>
          </GlassCard>

          <div className="grid grid-rows-2 gap-6">
            {[
              { name: "Michael T.", country: "🇨🇦 Canada", quote: "I was skeptical at first, but the withdrawals are instant and the profits are consistent. The transparency is unmatched.", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop" },
              { name: "Elena R.", country: "🇪🇸 Spain", quote: "Best customer support I've ever experienced in crypto. The platform is beautiful and incredibly easy to use.", img: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop" }
            ].map((r, i) => (
              <GlassCard key={i} className="flex flex-col justify-between">
                <div className="flex gap-1 text-amber-400 mb-3">
                  <Star className="w-3 h-3 fill-current" /><Star className="w-3 h-3 fill-current" /><Star className="w-3 h-3 fill-current" /><Star className="w-3 h-3 fill-current" /><Star className="w-3 h-3 fill-current" />
                </div>
                <p className="text-sm text-muted-foreground italic mb-4">"{r.quote}"</p>
                <div className="flex items-center gap-3 mt-auto">
                  <img src={r.img} className="w-8 h-8 rounded-full border border-white/20" alt={r.name} />
                  <div>
                    <p className="font-bold text-xs">{r.name}</p>
                    <p className="text-[10px] text-muted-foreground">{r.country}</p>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>


      </Section>

      {/* 9. Live Support & 6. Legal Documents Grid */}
      <Section className="pb-20">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Support */}
          <GlassCard className="border-primary/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
            <h3 className="font-bold text-2xl mb-2">Need Help?</h3>
            <p className="text-muted-foreground text-sm mb-6">Our dedicated support team is available 24/7 to assist you.</p>
            
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0"><Clock className="w-4 h-4 text-primary" /></div>
                <div>
                  <p className="text-muted-foreground">Response Time</p>
                  <p className="font-semibold text-white">Targeted within 2 Hours</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0"><Mail className="w-4 h-4 text-primary" /></div>
                <div>
                  <p className="text-muted-foreground">Business Email</p>
                  <a href="mailto:support@auratradeai.tech" className="font-semibold text-white hover:text-primary transition">support@auratradeai.tech</a>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4 text-green-500" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                  </svg>
                </div>
                <div>
                  <p className="text-muted-foreground">WhatsApp</p>
                  <a href="#" className="font-semibold text-white hover:text-green-500 transition">+1 (555) 019-2834</a>
                </div>
              </div>
            </div>

            <button className="w-full bg-primary text-primary-foreground font-semibold py-3 rounded-xl hover:bg-primary/90 transition flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(var(--primary),0.3)]">
              <MessageCircle className="w-5 h-5" />
              Open Live Chat
            </button>
          </GlassCard>

          {/* Legal Documents */}
          <GlassCard>
            <div className="flex items-center gap-3 mb-6">
              <FileCheck className="w-6 h-6 text-primary" />
              <h3 className="font-bold text-2xl">Legal Documents</h3>
            </div>
            <p className="text-muted-foreground text-sm mb-6">Access our public policies, terms, and regulatory compliance documents.</p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: "Terms & Conditions", to: "/terms" },
                { label: "Privacy Policy", to: "/privacy" },
                { label: "Risk Disclosure", to: "/terms" },
                { label: "AML Policy", to: "/terms" },
                { label: "KYC Policy", to: "/terms" },
              ].map((doc, i) => (
                <Link key={i} to={doc.to} className="flex items-center justify-between p-3 rounded-lg border border-white/5 bg-white/5 hover:bg-white/10 hover:border-primary/30 transition-colors group">
                  <span className="text-sm font-medium text-white/90 group-hover:text-white">{doc.label}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              ))}
            </div>
          </GlassCard>
        </div>
      </Section>
    </>
  );
}
