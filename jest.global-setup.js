// A non-UTC zone makes time-zone bugs fail in tests instead of passing by accident.
module.exports = () => {
  process.env.TZ = 'America/New_York';
};
