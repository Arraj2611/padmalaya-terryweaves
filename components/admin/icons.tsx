// Line icons for the admin, 24px grid, drawn with currentColor.
type P = { className?: string; size?: number };
const S = ({ d, className, size = 20, fill }: P & { d: React.ReactNode; fill?: boolean }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill={fill ? "currentColor" : "none"} stroke={fill ? "none" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
export const IHome = (p: P) => <S {...p} d={<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h5v-6h4v6h5V10" /></>} />;
export const ILeads = (p: P) => <S {...p} d={<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2" /></>} />;
export const IPlus = (p: P) => <S {...p} d={<path d="M12 5v14M5 12h14" />} />;
export const IBox = (p: P) => <S {...p} d={<><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z" /><path d="M3 7.5L12 12l9-4.5M12 12v9" /></>} />;
export const ISearch = (p: P) => <S {...p} d={<><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>} />;
export const IChevron = (p: P) => <S {...p} d={<path d="M9 5l7 7-7 7" />} />;
export const IBack = (p: P) => <S {...p} d={<path d="M15 5l-7 7 7 7" />} />;
export const IPhone = (p: P) => <S {...p} d={<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 005.1 5.1l1.4-2.3L19 14.5V18a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z" />} />;
export const IMail = (p: P) => <S {...p} d={<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M4 7l8 6 8-6" /></>} />;
export const IDownload = (p: P) => <S {...p} d={<><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 20h14" /></>} />;
export const IUpload = (p: P) => <S {...p} d={<><path d="M12 15V4M7 9l5-5 5 5" /><path d="M5 20h14" /></>} />;
export const IOut = (p: P) => <S {...p} d={<><path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3" /><path d="M10 8l-4 4 4 4M6 12h10" /></>} />;
export const IExternal = (p: P) => <S {...p} d={<><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h4" /></>} />;
export const ICal = (p: P) => <S {...p} d={<><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>} />;
export const IAlert = (p: P) => <S {...p} d={<><path d="M12 3l9.5 17h-19z" /><path d="M12 10v4.5M12 17.5v.01" /></>} />;
export const IClock = (p: P) => <S {...p} d={<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>} />;
export const IFlame = (p: P) => <S {...p} d={<path d="M12 21c4 0 7-2.7 7-6.6 0-4-3.4-6-4.4-9.4-1.8 1.6-2.6 3.3-2.6 5.2C10.6 9 9.8 7.6 9.6 6 7 8.2 5 11 5 14.4 5 18.3 8 21 12 21z" />} />;
export const ITrophy = (p: P) => <S {...p} d={<><path d="M8 4h8v5a4 4 0 01-8 0z" /><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4" /></>} />;
export const IInbox = (p: P) => <S {...p} d={<><path d="M3 13l2.5-8h13L21 13v6H3z" /><path d="M3 13h5l1.5 2.5h5L16 13h5" /></>} />;
export const INote = (p: P) => <S {...p} d={<><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 12h7M9 16h5" /></>} />;
export const IUser = (p: P) => <S {...p} d={<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>} />;
export const IFilter = (p: P) => <S {...p} d={<path d="M4 5h16l-6 7.5V19l-4 2v-8.5z" />} />;
export const IWhatsApp = (p: P) => (
  <S {...p} fill d={<path d="M12 2.2A9.7 9.7 0 003.7 16.9L2.3 21.8l5-1.3A9.7 9.7 0 1012 2.2zm0 17.7a8 8 0 01-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1112 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8s-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3a.4.4 0 000-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 00-.6.3 2.6 2.6 0 00-.8 1.9 4.5 4.5 0 001 2.4 10.2 10.2 0 003.9 3.4c1.4.6 2 .7 2.7.6a2.3 2.3 0 001.5-1.1 1.9 1.9 0 00.1-1.1c0-.1-.2-.2-.4-.3z" />} />
);
export const CHANNEL_ICON: Record<string, (p: P) => React.ReactElement> = { WhatsApp: IWhatsApp, Call: IPhone, Email: IMail, "In person": IUser, Note: INote };
