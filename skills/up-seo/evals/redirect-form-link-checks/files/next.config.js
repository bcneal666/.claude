module.exports = {
  async redirects() {
    return [{ source: '/old-shop', destination: '/shop', permanent: true }]
  },
}
