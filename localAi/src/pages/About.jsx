import React from 'react';

const About = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <header className="text-center mb-12">
        <h1 className="text-4xl font-bold text-blue-900 mb-4">
          About LocalAI
        </h1>
        <p className="text-lg text-blue-600">
          Your trusted platform for real-time public safety and emergency information
        </p>
      </header>
      
      <main className="space-y-12">
        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-blue-100 shadow-lg">
          <h2 className="text-3xl font-bold text-blue-900 mb-4">
            Our Mission
          </h2>
          <p className="text-blue-700 leading-relaxed text-lg">
            LocalAI is dedicated to providing real-time public safety information and emergency alerts 
            to keep communities informed and safe. We believe that timely, accurate information can save lives 
            and help people make better decisions during critical situations.
          </p>
        </section>
        
        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-blue-100 shadow-lg">
          <h2 className="text-3xl font-bold text-blue-900 mb-4">
            What We Do
          </h2>
          <p className="text-blue-700 leading-relaxed text-lg">
            Our platform aggregates emergency alerts, public safety announcements, and community updates from 
            verified sources including local authorities, emergency services, and official agencies. We provide 
            a centralized hub where citizens can access critical information quickly and efficiently.
          </p>
        </section>
        
        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-blue-100 shadow-lg">
          <h2 className="text-3xl font-bold text-blue-900 mb-4">
            Our Commitment
          </h2>
          <p className="text-blue-700 leading-relaxed text-lg">
            We're committed to maintaining the highest standards of accuracy and timeliness in our information. 
            Our team works around the clock to ensure that emergency alerts and public safety information 
            reaches those who need it most, when they need it most.
          </p>
        </section>
        
        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-blue-100 shadow-lg">
          <h2 className="text-3xl font-bold text-blue-900 mb-6">
            Our Values
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-2">
                Speed & Accuracy
              </h3>
              <p className="text-blue-700">
                We deliver emergency information as quickly as possible while maintaining the highest standards of accuracy.
              </p>
            </div>
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-2">
                Community Safety
              </h3>
              <p className="text-blue-700">
                Everything we do is focused on keeping communities safe and informed during emergencies.
              </p>
            </div>
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-2">
                Reliability
              </h3>
              <p className="text-blue-700">
                Our platform is built to be dependable when it matters most - during critical situations.
              </p>
            </div>
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="text-xl font-semibold text-blue-900 mb-2">
                Transparency
              </h3>
              <p className="text-blue-700">
                We clearly indicate information sources and provide context for all emergency alerts and updates.
              </p>
            </div>
          </div>
        </section>
        
        <section className="bg-white rounded-2xl p-6 sm:p-8 border border-blue-100 shadow-lg">
          <h2 className="text-3xl font-bold text-blue-900 mb-4">
            Get in Touch
          </h2>
          <p className="text-blue-700 leading-relaxed mb-6 text-lg">
            Have questions about our emergency services or want to partner with us? We'd love to hear from you!
          </p>
          <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
            <p className="text-blue-800 mb-2">
              <strong>Emergency Services:</strong> For immediate emergencies, please call 911
            </p>
            <p className="text-blue-800 mb-2">
              <strong>General Inquiries:</strong> info@localai.com
            </p>
            <p className="text-blue-800">
              <strong>Partnership Opportunities:</strong> partnerships@localai.com
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};

export default About;