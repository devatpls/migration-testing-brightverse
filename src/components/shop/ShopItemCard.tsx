import { Badge } from '@/components/ui/badge';
import { BpIcon } from '@/components/BpIcon';
import { Package } from 'lucide-react';
import bvLogoIcon from '@/assets/bv-logo-icon.svg';

export interface ShopItem {
  id: string;
  name: string;
  description: string | null;
  cost_points: number;
  category: string;
  stock: number | null;
  is_active: boolean;
  is_featured: boolean;
  image_urls: string[];
  icon_name: string | null;
}

interface ShopItemCardProps {
  item: ShopItem;
  onClick: () => void;
}

const categoryLabels: Record<string, string> = {
  apparel: 'Apparel',
  gear: 'Gear',
  accessories: 'Accessories',
  digital: 'Digital',
  cosmetic: 'Cosmetic',
  other: 'Other',
};

export function ShopItemCard({ item, onClick }: ShopItemCardProps) {
  const primaryImage = item.image_urls?.[0] || null;
  const soldOut = item.stock !== null && item.stock <= 0;

  // Color logic: neon-green=featured, grey=sold-out, purple=default
  const accent = soldOut ? '#4A4A4A' : item.is_featured ? '#39FF14' : '#A855F7';
  const isMuted = soldOut;

  return (
    <button
      type="button"
      onClick={onClick}
      className="block group text-left"
      aria-label={item.name}
    >
      <div
        className="relative hover:-translate-y-1 transition-all duration-200"
        style={{ width: '275px', height: '460px' }}
        onMouseEnter={(e) => { if (!isMuted) e.currentTarget.style.filter = `drop-shadow(0px 0px 14px ${accent})`; }}
        onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
      >
        {/* Notched card background */}
        {isMuted ? (
          <svg width="275" height="460" viewBox="0 0 275 460" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <foreignObject x="-4" y="-4" width="283" height="468">
              <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#bgblur_shop_grey_clip)', height: '100%', width: '100%' }} />
            </foreignObject>
            <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z" fill="url(#paint0_radial_shop_grey)" fillOpacity="0.2" stroke="#4A4A4A" strokeWidth="2"/>
            <defs>
              <clipPath id="bgblur_shop_grey_clip" transform="translate(4 4)">
                <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z"/>
              </clipPath>
              <radialGradient id="paint0_radial_shop_grey" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(137.5 230) rotate(90) scale(230 137.5)">
                <stop stopColor="#313131"/>
                <stop offset="1"/>
              </radialGradient>
            </defs>
          </svg>
        ) : item.is_featured ? (
          <svg width="275" height="460" viewBox="0 0 275 460" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <foreignObject x="-4" y="-4" width="283" height="468">
              <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#bgblur_shop_blue_clip)', height: '100%', width: '100%' }} />
            </foreignObject>
            <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z" fill="url(#paint0_radial_shop_blue)" fillOpacity="0.2" stroke="url(#paint1_linear_shop_blue)" strokeWidth="2"/>
            <defs>
              <clipPath id="bgblur_shop_blue_clip" transform="translate(4 4)">
                <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z"/>
              </clipPath>
              <radialGradient id="paint0_radial_shop_blue" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(-6.07036e-06 30.5) rotate(72.2481) scale(450.973 450.973)">
                <stop stopColor="#39FF14"/>
                <stop offset="1"/>
              </radialGradient>
              <linearGradient id="paint1_linear_shop_blue" x1="137.5" y1="0" x2="137.5" y2="460" gradientUnits="userSpaceOnUse">
                <stop stopColor="#39FF14"/>
                <stop offset="1" stopColor="#1A4D0A"/>
              </linearGradient>
            </defs>
          </svg>
        ) : (
          <svg width="275" height="460" viewBox="0 0 275 460" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <foreignObject x="-4" y="-4" width="283" height="468">
              <div style={{ backdropFilter: 'blur(2px)', clipPath: 'url(#bgblur_shop_red_clip)', height: '100%', width: '100%' }} />
            </foreignObject>
            <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z" fill="url(#paint0_radial_shop_red)" fillOpacity="0.2" stroke="url(#paint1_linear_shop_red)" strokeWidth="2"/>
            <defs>
              <clipPath id="bgblur_shop_red_clip" transform="translate(4 4)">
                <path d="M163.796 1H270C272.209 1 274 2.79086 274 5V455C274 457.209 272.209 459 270 459H5C2.79086 459 1 457.209 1 455V48C1 45.7909 2.79087 44 5 44H141.5C144.041 43.9999 146.307 42.3985 147.155 40.0029L160.025 3.66504C160.591 2.06791 162.102 1 163.796 1Z"/>
              </clipPath>
              <radialGradient id="paint0_radial_shop_red" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(-6.07036e-06 30.5) rotate(72.2481) scale(450.973 450.973)">
                <stop stopColor="#A855F7"/>
                <stop offset="1"/>
              </radialGradient>
              <linearGradient id="paint1_linear_shop_red" x1="137.5" y1="0" x2="137.5" y2="444" gradientUnits="userSpaceOnUse">
                <stop stopColor="#A855F7"/>
                <stop offset="1" stopColor="#6B21A8"/>
              </linearGradient>
            </defs>
          </svg>
        )}

        {/* Cost ribbon (top-left) — matches tournament prize ribbon */}
        <div
          className="absolute top-0 left-0 flex items-center gap-[5px] px-[10px]"
          style={{ width: '148px', height: '33px' }}
        >
          <svg width="148" height="33" viewBox="0 0 148 33" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
            <path fillRule="evenodd" clipRule="evenodd" d="M0 5C0 2.23858 2.23858 0 5 0H142.579C146.031 0 148.445 3.41522 147.292 6.66924L139.146 29.6692C138.439 31.6656 136.551 33 134.433 33H5C2.23857 33 0 30.7614 0 28V5Z" fill={accent}/>
          </svg>
          <span className="text-white text-sm font-bold font-body leading-[18px] relative z-10 inline-flex items-center gap-1">
            <BpIcon size={14} />
            {item.cost_points.toLocaleString()}
          </span>
        </div>

        {/* Stock badge (top-right) */}
        <div className="absolute right-[10px] top-[8px] flex items-center gap-[5px]">
          <Package className="w-[13px] h-[13px] text-white" />
          <span className="text-white text-[13px] font-bold font-body leading-[17px] text-right">
            {item.stock === null ? 'Unlimited' : `${item.stock} left`}
          </span>
        </div>

        {/* Content area below ribbon */}
        <div className="absolute left-0 top-[48px] w-[275px] bottom-0 flex flex-col rounded-[10px]">
          <div className="flex-1 p-2.5 flex flex-col gap-2.5">
            {/* Image */}
            <div className="w-[255px] h-[255px] relative rounded-[5px] overflow-hidden bg-muted/30">
              {isMuted && <div className="absolute inset-0 bg-black/50 z-10" />}
              {primaryImage ? (
                <img
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  src={primaryImage}
                  alt={item.name}
                  loading="lazy"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-muted/40 to-background">
                  <img src={bvLogoIcon} alt="" className="h-16 w-16 opacity-30" />
                </div>
              )}

              {/* Category badge (bottom-left of image) */}
              <div
                className="absolute left-[1px] top-[229px] flex items-center gap-[5px] p-[5px] rounded-tr-[5px] z-20"
                style={{
                  background: isMuted || item.is_featured ? '#020202' : '#3B0764',
                  border: `1px solid ${isMuted || item.is_featured ? '#464646' : '#A855F7'}`,
                }}
              >
                <span className="text-white text-[10px] font-bold font-body leading-[13px] uppercase tracking-wider">
                  {categoryLabels[item.category] ?? item.category}
                </span>
              </div>

              {/* Status badge (top-right of image) */}
              {(item.is_featured || soldOut) && (
                <div
                  className="absolute right-[3px] top-[3px] flex items-center justify-center px-[5px] py-px rounded-[5px] z-20"
                  style={{ background: accent }}
                >
                  <span className="text-white text-sm font-bold font-body leading-[18px] text-right">
                    {soldOut ? 'Sold Out' : 'Featured'}
                  </span>
                </div>
              )}
            </div>

            {/* Name */}
            <div className="px-1">
              <h3 className="font-display tracking-wider text-white text-base leading-tight line-clamp-2 group-hover:text-glow">
                {item.name}
              </h3>
            </div>

            {/* CTA row — mirrors tournament entry-fee row */}
            <div className="flex flex-col items-start mt-auto">
              <span className="w-[128px] text-center text-white text-[10px] font-bold font-body leading-[13px]">REDEEM COST</span>
              <div
                className="w-[255px] h-7 flex items-center rounded-[10px] overflow-hidden"
                style={{
                  background: `linear-gradient(180deg, rgba(102, 102, 102, 0.5) 0%, rgba(0, 0, 0, 0.5) 100%), ${accent}`,
                  backgroundBlendMode: 'hard-light, normal',
                  border: '1px solid #FFFFFF',
                  boxShadow: `0px 0px 10px ${accent}`,
                }}
              >
                <div className="flex-1 h-7 flex items-center justify-center p-[5px] bg-black rounded-[10px] border border-white">
                  <span className="text-white text-sm font-bold font-body leading-[18px] inline-flex items-center gap-1">
                    <BpIcon size={13} />
                    {item.cost_points.toLocaleString()}
                  </span>
                </div>
                <div className="flex-1 h-7 flex items-center justify-center p-[5px]" style={{ opacity: soldOut ? 0.4 : 1 }}>
                  <span className="text-white text-sm font-bold font-body leading-[18px] text-center flex-1">
                    {soldOut ? 'Sold Out' : 'Coming Soon'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
