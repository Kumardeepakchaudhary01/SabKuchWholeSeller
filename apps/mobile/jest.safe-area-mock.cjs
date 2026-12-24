/* eslint-disable @typescript-eslint/no-require-imports */
const React = require('react');

function SafeAreaProvider({ children }) {
  return React.createElement('SafeAreaProvider', null, children);
}

function SafeAreaView(props) {
  const { children, ...rest } = props;
  return React.createElement('SafeAreaView', rest, children);
}

module.exports = {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets: () => ({ top: 24, right: 0, bottom: 16, left: 0 }),
};
