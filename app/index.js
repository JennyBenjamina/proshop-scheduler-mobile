// Sends people to the right place: sign in, set up or join a course, or their schedule.
import { Redirect } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { Loading } from '../src/ui/ui'

export default function Index() {
  const { mode, session, courses, membership } = useApp()
  if (!mode) return <Redirect href="/welcome" />
  if (session === undefined || (session && courses === null)) return <Loading />
  if (!session) return <Redirect href="/welcome" />
  if (!courses.length || !membership) return <Redirect href="/start" />
  return <Redirect href={membership.staffId ? '/mine' : '/month'} />
}
