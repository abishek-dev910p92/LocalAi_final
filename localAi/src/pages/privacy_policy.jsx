import React, { useState } from "react";
import {
  Shield,
  Lock,
  Eye,
  Cpu,
  Database,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";

const PrivacyPolicy = () => {
  const [activeSection, setActiveSection] = useState(0);

  const sections = [
    {
      title: "Local-First Data Processing",
      icon: <Cpu className="w-5 h-5" />,
      content: `
Local AI TV is designed with a privacy-first architecture. 
All AI inference, media analysis, personalization, and content generation 
occur **locally on your device**.

We do **not** upload:
• Media files
• Camera or microphone feeds
• Prompts or generated outputs

unless you explicitly enable a cloud-based feature.
      `,
    },
    {
      title: "Information We Collect",
      icon: <Eye className="w-5 h-5" />,
      content: `
We collect only minimal data required to operate the service:

• Device type & OS version  
• Anonymous diagnostics & crash logs  
• IP address (for security & regional compliance)

If you create an account, we store:
• Email address  
• App preferences  

We **do not monitor or view** what your Local AI generates.
      `,
    },
    {
      title: "AI Models & Training Policy",
      icon: <Database className="w-5 h-5" />,
      content: `
Your data is **never used to train global AI models**.

Any optional feedback you submit is:
• Fully opt-in  
• Anonymized  
• Stripped of personal identifiers  

This complies with 2026 AI transparency & governance standards.
      `,
    },
    {
      title: "Data Storage & Retention",
      icon: <Lock className="w-5 h-5" />,
      content: `
Most data is stored locally using:
• Browser LocalStorage
• IndexedDB
• Secure device storage

You can delete all local data at any time via:
• App settings
• Browser storage controls

Server-side data (if any) is retained only as long as legally required.
      `,
    },
    {
      title: "Your Rights (GDPR / CCPA / DPDP)",
      icon: <Shield className="w-5 h-5" />,
      content: `
You have the right to:
• Access your data
• Correct inaccuracies
• Request deletion
• Withdraw consent
• Data portability

Requests can be made via:
privacy@localaitv.com
      `,
    },
    {
      title: "Terms & Conditions of Use",
      icon: <FileText className="w-5 h-5" />,
      content: `
By using Local AI TV, you agree to the following terms:

1. **License**
Local AI TV grants you a non-exclusive, non-transferable license 
to use the software for personal or commercial use.

2. **User Responsibility**
You are responsible for:
• Content generated using AI
• Compliance with local laws
• Ethical and lawful usage

3. **Prohibited Use**
You may not use Local AI TV to:
• Violate laws or regulations
• Generate harmful or illegal content
• Reverse engineer or resell the software

4. **No Warranty**
The software is provided "AS IS" without warranties of any kind.

5. **Limitation of Liability**
Local AI TV shall not be liable for:
• Data loss
• Indirect or consequential damages
• Misuse of AI-generated content

6. **Updates & Changes**
We may update these terms periodically.
Continued use constitutes acceptance of updates.
      `,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 bg-slate-50 min-h-screen font-sans text-slate-900">
      <header className="mb-10 text-center">
        <div className="inline-block p-3 bg-blue-100 rounded-full mb-4">
          <Lock className="w-8 h-8 text-blue-600" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight">
          Privacy Policy & Terms
        </h1>
        <p className="mt-2 text-slate-500">
          Last Updated: January 14, 2026
        </p>
      </header>

      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {sections.map((section, index) => (
          <div
            key={index}
            className="border-b border-slate-100 last:border-none"
          >
            <button
              onClick={() =>
                setActiveSection(activeSection === index ? null : index)
              }
              className="w-full flex items-center justify-between p-5 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <span className="text-blue-500">{section.icon}</span>
                <span className="font-semibold text-lg">
                  {section.title}
                </span>
              </div>
              {activeSection === index ? (
                <ChevronUp />
              ) : (
                <ChevronDown />
              )}
            </button>

            {activeSection === index && (
              <div className="p-5 pt-0 text-slate-600 whitespace-pre-line leading-relaxed bg-slate-50/50">
                {section.content}
              </div>
            )}
          </div>
        ))}
      </section>

      <footer className="mt-10 p-6 bg-blue-600 rounded-2xl text-white">
        <h3 className="font-bold text-xl mb-2 flex items-center gap-2">
          <Shield className="w-5 h-5" /> Privacy-First Commitment
        </h3>
        <p className="text-blue-100 text-sm">
          Local AI TV is built to keep intelligence on your device — not
          in the cloud.  
          For legal or privacy questions, contact us at{" "}
          <a
            href="mailto:privacy@localaitv.com"
            className="underline font-medium"
          >
            privacy@localaitv.com
          </a>
        </p>
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
