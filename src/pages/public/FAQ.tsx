export default function FAQ() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-bold text-gray-900 mb-8">FAQ</h1>
      <div className="space-y-8">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">What is Truist Wallet?</h3>
          <p className="text-gray-700 mt-2">Truist Wallet is a wallet technology platform, not a bank. We provide secure tools for managing multi-currency digital assets.</p>
        </div>
        <div>
          <h3 className="text-xl font-semibold text-gray-900">How to create an account?</h3>
          <p className="text-gray-700 mt-2">Simply click "Get Started" on our homepage and follow the registration and KYC verification steps.</p>
        </div>
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Is Truist Wallet secure?</h3>
          <p className="text-gray-700 mt-2">Yes, we prioritize security with encrypted transactions, fraud monitoring, and strict KYC compliance.</p>
        </div>
      </div>
    </div>
  );
}
