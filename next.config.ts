import type {NextConfig} from 'next';
import withIntl from 'next-intl/plugin';
const config:NextConfig={
  poweredByHeader:false,
  skipTrailingSlashRedirect:true,
  turbopack:{root:process.cwd()},
  devIndicators:false,
  distDir:process.env.WSG_DIST_DIR||'.next',
  images:{qualities:[75,83],remotePatterns:process.env.R2_PUBLIC_URL?[new URL(process.env.R2_PUBLIC_URL.replace(/\/$/,'')+'/**')]:[]},
  async headers(){return [{source:'/:path*',headers:[
    {key:'X-Content-Type-Options',value:'nosniff'},
    {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
    {key:'X-Frame-Options',value:'DENY'},
    {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
  ]},{source:'/admin/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}];},
};
export default withIntl('./i18n/request.ts')(config);
