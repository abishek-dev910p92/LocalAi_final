import React from "react";
import { Link } from "react-router-dom";
import Logo from "../assets/images/logo.png";
import {
  AlertTriangle,
  Phone,
  Mail,
  MapPin,
  Twitter,
  Facebook,
  Instagram,
  Youtube,
} from "lucide-react";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-slate-200 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          
          {/* Brand */}
          <div className="md:col-span-4 space-y-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg flex items-center justify-center" style={{width: "180px"}}>
               <img src={Logo} alt="LocalAI Logo"/>
              </div>
              
            </div>

            <p className="text-sm leading-relaxed text-black max-w-sm">
              Delivering verified local news, emergency alerts, and public safety
              information through AI-assisted broadcasting and reporting.
            </p>

            <div className="flex items-center gap-4 pt-2">
              {[Twitter, Facebook, Instagram, Youtube].map((Icon, idx) => (
                <a
                  key={idx}
                  href="#"
                  aria-label="Social link"
                  className="p-2 rounded-md border border-slate-800 hover:border-slate-600 hover:text-black transition"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-5 grid grid-cols-2 gap-8">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-black mb-4">
                Services
              </h4>
              <ul className="space-y-3 text-sm">
                <li><a href="#" className="hover:text-blue-600 text-black  transition">Emergency Alerts</a></li>
                <li><a href="#" className="hover:text-blue-600 text-black transition">Local News</a></li>
                <li><a href="#" className="hover:text-blue-600 text-black transition">Community Updates</a></li>
                <li><a href="#" className="hover:text-blue-600 text-black transition">Incident Reports</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-widest text-black mb-4">
                Resources
              </h4>
              <ul className="space-y-3 text-sm">
                <li><a href="#" className="hover:text-blue-600 text-black transition">Safety Guidelines</a></li>
                <li><a href="#" className="hover:text-blue-600 text-black transition">Emergency Procedures</a></li> 
                <li><a href="#" className="hover:text-blue-600 text-black transition">Help Center</a></li>
                <li><Link to="/privacy-policy" className="hover:text-blue-600 text-black transition">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>

          {/* Contact */}
          <div className="md:col-span-3 space-y-5">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-black">
              Contact
            </h4>



            <div className="flex items-start gap-3 text-sm">
              <Mail className="h-4 w-4 mt-1 text-black" />
              <a
                href="mailto:support@localaitv.com"
                className="hover:text-blue-600 text-black transition"
              >
                support@localaitv.com
              </a>
            </div>

            <div className="flex items-start gap-3 text-sm">
              <MapPin className="h-6 w-10 mt-1 text-black" />
              <span className="text-black">4th Floor Plot no. 47,48,49 Street no. 1, Street Number 2, Patrika Nagar, Madhapur, Telangana 500081</span>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-black">
          <p>© {year} LocalAI. All rights reserved.</p>

          <div className="flex gap-6">
            <a href="/privacy-policy" className="hover:text-black transition">Privacy</a>
            <a href="/privacy-policy" className="hover:text-black transition">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
