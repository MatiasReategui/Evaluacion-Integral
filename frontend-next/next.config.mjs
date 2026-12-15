import bundleAnalyzer from '@next/bundle-analyzer';

const esProduccion = process.env.NODE_ENV === 'production';
const compiladoEn = new Date().toISOString();


const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false, 
  compress: true, 
  productionBrowserSourceMaps: false, 
  compiler: {
    
    removeConsole: esProduccion ? { exclude: ['error', 'warn', 'info'] } : false
  },
  webpack(config, { webpack }) {
    config.plugins.push(new webpack.DefinePlugin({ __BUILD_TIME__: JSON.stringify(compiladoEn) }));
    return config;
  }
};


const conAnalizador = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' });
export default conAnalizador(nextConfig);
