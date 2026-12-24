import { fromMail } from '../../../lib/account/mail';

export const GET = fromMail(({ run }) => `/konto/drucke/${encodeURIComponent(run ?? '')}`);
