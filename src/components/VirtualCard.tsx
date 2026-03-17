import React, { useState, useEffect } from 'react';
import { Lock, Unlock, Trash2, Wifi, Copy, Check } from 'lucide-react';

interface VirtualCardProps {
  card: {
    id: string;
    card_number: string;
    expiry_month: string;
    expiry_year: string;
    cvv: string;
    billing_address: string;
    zip_code: string;
    balance: number;
    status: 'Pending' | 'Active' | 'Frozen' | 'Deleted';
  };
  userName?: string;
  onAction: (action: string) => void;
}

export default function VirtualCard({ card, userName = 'TRUIST CUSTOMER', onAction }: VirtualCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (copiedField) {
      const timer = setTimeout(() => setCopiedField(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [copiedField]);

  const formatCardNumber = (num: string) => {
    if (card.status === 'Pending') return '0000 0000 0000 0000';
    return num ? num.replace(/(\d{4})/g, '$1 ').trim() : '';
  };

  const handleCopy = (text: string, field: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (card.status === 'Pending') return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
  };

  const CopyTooltip = ({ field }: { field: string }) => (
    <div className={`absolute -top-8 left-1/2 -translate-x-1/2 bg-green-500 text-white text-[10px] px-2 py-1 rounded shadow-lg transition-opacity duration-300 flex items-center gap-1 z-50 ${copiedField === field ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      <Check className="h-3 w-3" /> Copied!
    </div>
  );

  return (
    <div className="flex flex-col gap-8 items-center">
      <div 
        className="w-[380px] h-[240px] perspective-1000 cursor-pointer group"
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <div className={`relative w-full h-full transition-transform duration-700 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
          
          {/* Front Side */}
          <div className="absolute w-full h-full backface-hidden rounded-[20px] p-8 text-white shadow-2xl overflow-hidden bg-gradient-to-br from-[#1a1a1a] via-[#2d2d2d] to-[#1a1a1a] border border-white/10">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-20 pointer-events-none">
              <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.1)_0%,_transparent_70%)]" />
            </div>

            <div className="relative z-10 h-full flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="flex flex-col">
                  <span className="text-xl font-black tracking-tighter italic">TRUISPAY</span>
                  <span className="text-[10px] uppercase tracking-[0.2em] opacity-60 font-bold -mt-1">Mastercard</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                    card.status === 'Active' ? 'bg-green-500/20 text-green-400' : 
                    card.status === 'Frozen' ? 'bg-yellow-500/20 text-yellow-400' : 
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {card.status}
                  </span>
                  <Wifi className="h-5 w-5 mt-2 opacity-40 rotate-90" />
                </div>
              </div>

              <div className="mt-2">
                <div className="w-11 h-8 bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-600 rounded-md opacity-90 shadow-inner" />
              </div>

              <div 
                className="relative text-xl font-mono tracking-[0.15em] drop-shadow-lg text-gray-100 hover:text-white transition-colors group/number"
                onClick={(e) => handleCopy(card.card_number, 'number', e)}
              >
                {formatCardNumber(card.card_number)}
                <Copy className="absolute -right-6 top-1/2 -translate-y-1/2 h-3 w-3 opacity-0 group-hover/number:opacity-50 transition-opacity" />
                <CopyTooltip field="number" />
              </div>

              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <span className="text-[8px] uppercase tracking-widest opacity-50 mb-1">Card Holder</span>
                  <span className="text-sm font-medium tracking-wide uppercase truncate max-w-[130px]">{userName}</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[8px] uppercase tracking-widest opacity-50 mb-1">Balance</span>
                  <span className="text-xs font-medium tracking-wide">${card.balance?.toFixed(2) || '0.00'}</span>
                </div>
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="text-[8px] uppercase tracking-widest opacity-50 mb-1">Expires</span>
                    <span className="text-sm font-medium">{card.expiry_month}/{card.expiry_year}</span>
                  </div>
                  {/* Mastercard Logo */}
                  <div className="flex -space-x-3 items-center">
                    <div className="w-8 h-8 rounded-full bg-[#eb001b] opacity-90" />
                    <div className="w-8 h-8 rounded-full bg-[#f79e1b] opacity-90" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Back Side */}
          <div className="absolute w-full h-full backface-hidden rotate-y-180 rounded-[20px] bg-[#1a1a1a] text-white shadow-2xl overflow-hidden border border-white/10">
            <div className="mt-6 bg-[#000] h-12 w-full" />
            
            <div className="px-8 py-4 flex flex-col h-[calc(100%-72px)]">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1 h-9 bg-white/5 rounded flex items-center justify-end px-4 italic text-gray-500 text-[10px]">
                  Authorized Signature
                </div>
                <div 
                  className="relative flex flex-col group/cvv"
                  onClick={(e) => handleCopy(card.cvv, 'cvv', e)}
                >
                  <span className="text-[7px] uppercase tracking-widest opacity-50 mb-0.5 flex items-center gap-1">
                    CVV <Copy className="h-2 w-2 opacity-0 group-hover/cvv:opacity-100 transition-opacity" />
                  </span>
                  <div className="bg-white text-black px-2 py-0.5 rounded font-bold text-xs">
                    {card.cvv}
                  </div>
                  <CopyTooltip field="cvv" />
                </div>
              </div>

              <div className="space-y-2.5">
                <div 
                  className="relative group/address"
                  onClick={(e) => handleCopy(card.billing_address, 'address', e)}
                >
                  <span className="text-[7px] uppercase tracking-widest opacity-50 block mb-0.5 flex items-center gap-1">
                    Billing Address <Copy className="h-2 w-2 opacity-0 group-hover/address:opacity-100 transition-opacity" />
                  </span>
                  <p className="text-[10px] leading-tight opacity-80 line-clamp-2 hover:text-white transition-colors">{card.billing_address}</p>
                  <CopyTooltip field="address" />
                </div>
                <div 
                  className="relative group/zip"
                  onClick={(e) => handleCopy(card.zip_code, 'zip', e)}
                >
                  <span className="text-[7px] uppercase tracking-widest opacity-50 block mb-0.5 flex items-center gap-1">
                    Zip Code <Copy className="h-2 w-2 opacity-0 group-hover/zip:opacity-100 transition-opacity" />
                  </span>
                  <p className="text-[10px] opacity-80 font-medium hover:text-white transition-colors">{card.zip_code}</p>
                  <CopyTooltip field="zip" />
                </div>
              </div>

              <div className="mt-auto pt-3 border-t border-white/5 flex justify-between items-center opacity-30">
                <span className="text-[7px] uppercase tracking-widest">Truispay Corp</span>
                <div className="flex -space-x-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/20" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {card.status === 'Active' && (
          <button 
            onClick={(e) => { e.stopPropagation(); onAction('Freeze'); }} 
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 px-6 py-2.5 rounded-xl transition-all active:scale-95 text-sm font-semibold"
          >
            <Lock className="h-4 w-4 text-yellow-500" /> Freeze Card
          </button>
        )}
        {card.status === 'Frozen' && (
          <button 
            onClick={(e) => { e.stopPropagation(); onAction('Activate'); }} 
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 px-6 py-2.5 rounded-xl transition-all active:scale-95 text-sm font-semibold"
          >
            <Unlock className="h-4 w-4 text-green-500" /> Unfreeze Card
          </button>
        )}
        <button 
          onClick={(e) => { e.stopPropagation(); onAction('Delete'); }} 
          className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 px-6 py-2.5 rounded-xl transition-all active:scale-95 text-sm font-semibold"
        >
          <Trash2 className="h-4 w-4" /> Terminate
        </button>
      </div>
    </div>
  );
}
