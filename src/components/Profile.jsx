import { ProfileForm } from './ProfileForm'
import { useParams } from 'react-router-dom'

export const Profile = () => {
  const { userId } = useParams()
  return (
    <div>
      <ProfileForm userId={userId} />
    </div>
  )
}
