import { Redirect, useLocalSearchParams } from 'expo-router';

export default function ResultsRedirect() {
  const { q } = useLocalSearchParams<{ q?: string | string[] }>();
  const query = Array.isArray(q) ? q[0] : q;
  return <Redirect href={query ? { pathname: '/(tabs)/discover', params: { q: query } } : '/(tabs)/discover'} />;
}
