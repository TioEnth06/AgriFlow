/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // Wagmi's Base Account connector dynamically imports a Coinbase SDK that
    // depends on optional payment packages we do not use.
    config.resolve.alias = {
      ...config.resolve.alias,
      "@base-org/account": false,
      "@react-native-async-storage/async-storage": false,
      "pino-pretty": false,
    };
    config.externals.push("pino-pretty", "lokijs", "encoding");
    return config;
  },
};

export default nextConfig;
