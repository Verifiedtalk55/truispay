import { useParams } from 'react-router-dom';

const contentMap: Record<string, { title: string; body: string }> = {
  'about': { title: 'About Us', body: 'Truist Wallet is a leading wallet technology provider, empowering global citizens with secure, fast, and reliable digital asset management tools.' },
  'careers': { title: 'Careers', body: 'Join our team of innovators and help us shape the future of global financial technology.' },
  'blog': { title: 'Blog', body: 'Read our latest insights on wallet technology, finance trends, and asset management.' },
  'press': { title: 'Press', body: 'For media inquiries, please contact our press team at press@truistwallet.com.' },
  'contact': { title: 'Contact Us', body: 'Reach out to our support team at support@truistwallet.com for assistance.' },
  'privacy': { title: 'Privacy Policy', body: 'Your privacy is our priority. We use industry-standard security to protect your data.' },
  'terms': { title: 'Terms of Service', body: 'By using Truist Wallet, you agree to our terms of service and acceptable use policies.' },
  'acceptable-use': { title: 'Acceptable Use Policy', body: 'Our platform is designed for legitimate financial activities. Please review our acceptable use policy.' },
  'faq': { title: 'FAQ', body: 'Find answers to common questions about Truist Wallet technology and services.' },
};

export default function ContentPage() {
  const { slug } = useParams<{ slug: string }>();
  const content = slug ? contentMap[slug] : null;

  if (!content) {
    return <div className="p-12 text-center">Page not found.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-bold text-gray-900 mb-8">{content.title}</h1>
      <p className="text-lg text-gray-700 leading-relaxed">{content.body}</p>
    </div>
  );
}
