import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Globe, Zap, Briefcase, Plane, Users, Lock, CheckCircle } from 'lucide-react';
import BlogSlider from '../../components/BlogSlider';

export default function Home() {
  return (
    <div className="bg-white">
      {/* Hero Section */}
      <div className="relative isolate px-6 pt-14 lg:px-8 bg-gray-900 text-white">
        <div className="mx-auto max-w-4xl py-32 sm:py-48 lg:py-56 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            The modern wallet for global citizens
          </h1>
          <p className="mt-6 text-lg leading-8 text-gray-300">
            Manage your assets with precision. Secure, fast, and reliable wallet technology designed for your needs.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Link
              to="/register"
              className="rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 flex items-center gap-2"
            >
              Get started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Trust & Security */}
      <div className="py-24 bg-gray-50">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900">Safety First</h2>
          <p className="mt-4 text-gray-600 max-w-2xl mx-auto">We prioritize your safety with secure infrastructure, KYC verification, fraud monitoring, and encrypted financial transactions.</p>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-xl shadow-sm"><Lock className="mx-auto h-10 w-10 text-indigo-600 mb-4"/><h3>Encrypted Transactions</h3></div>
            <div className="bg-white p-6 rounded-xl shadow-sm"><CheckCircle className="mx-auto h-10 w-10 text-indigo-600 mb-4"/><h3>KYC Verified</h3></div>
            <div className="bg-white p-6 rounded-xl shadow-sm"><Shield className="mx-auto h-10 w-10 text-indigo-600 mb-4"/><h3>Fraud Monitoring</h3></div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-16">Core Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {[
              { title: 'Multi-Currency Wallet', desc: 'Hold balances in USD, GBP, EUR, and USDC. Manage funds from a single dashboard.' },
              { title: 'Instant Currency Conversion', desc: 'Convert currencies instantly with transparent exchange rates.' },
              { title: 'Global Money Transfers', desc: 'Send funds to other users or external bank accounts, simple and trackable.' },
              { title: 'Foreign Receiving Accounts', desc: 'Request foreign accounts to receive international payments easily.' },
            ].map(f => (
              <div key={f.title} className="border-l-4 border-indigo-600 pl-6">
                <h3 className="text-xl font-semibold">{f.title}</h3>
                <p className="mt-2 text-gray-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How it Works */}
      <div className="py-24 bg-gray-900 text-white">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-16">How it Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
            {['Create Account', 'Verify Identity', 'Add Funds', 'Send/Convert', 'Manage'].map((step, i) => (
              <div key={step} className="text-center">
                <div className="bg-indigo-600 rounded-full h-12 w-12 flex items-center justify-center mx-auto mb-4 font-bold">{i+1}</div>
                <p className="font-semibold">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Who it is for */}
      <div className="py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-16">Who it is for</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { title: 'Freelancers', desc: 'Receive global payments easily.' },
              { title: 'Digital Nomads', desc: 'Manage finances while working worldwide.' },
              { title: 'Travelers', desc: 'Hold multiple currencies, avoid complications.' },
              { title: 'Online Businesses', desc: 'Manage global operations efficiently.' },
            ].map(item => (
              <div key={item.title} className="bg-gray-50 p-6 rounded-xl">
                <h3 className="font-semibold text-lg">{item.title}</h3>
                <p className="mt-2 text-gray-600 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Why Choose */}
      <div className="py-24 bg-gray-50">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-12">Why Choose Truist Wallet</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {['Fast Transactions', 'Multi-currency support', 'Secure infrastructure', 'Transparent fees', 'Easy-to-use dashboard'].map(item => (
              <div key={item} className="bg-white p-6 rounded-xl shadow-sm font-semibold">{item}</div>
            ))}
          </div>
        </div>
      </div>

      {/* Community */}
      <div className="py-24 text-center">
        <h2 className="text-3xl font-bold">Join our community</h2>
        <p className="mt-4 text-gray-600">Connect with other users, learn financial tips, and access updates.</p>
        <Link to="/content/community" className="mt-8 inline-block bg-indigo-600 text-white px-6 py-3 rounded-md font-semibold">Join Now</Link>
      </div>

      {/* Blog */}
      <div className="py-24 bg-gray-50 text-center">
        <h2 className="text-3xl font-bold">Latest Insights</h2>
        <p className="mt-4 text-gray-600 max-w-2xl mx-auto">Our blog covers fintech innovation, digital banking, money management, freelancing finance, and remote work finance.</p>
        <Link to="/blog" className="mt-8 inline-block bg-gray-900 text-white px-6 py-3 rounded-md font-semibold">Read the Blog</Link>
        <BlogSlider />
      </div>

      {/* Contact */}
      <div className="py-24 text-center">
        <h2 className="text-3xl font-bold">Need Support?</h2>
        <p className="mt-4 text-gray-600">Reach us via support tickets, email, or our help center.</p>
        <Link to="/content/contact" className="mt-8 inline-block bg-indigo-600 text-white px-6 py-3 rounded-md font-semibold">Contact Support</Link>
      </div>
    </div>
  );
}
