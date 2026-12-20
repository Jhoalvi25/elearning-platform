import { initials } from '../../lib/format';

const SIZES = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-20 text-2xl' };

export default function Avatar({ user, size = 'md', className = '' }) {
  const classes = `${SIZES[size]} shrink-0 rounded-full ${className}`;
  if (user?.avatarUrl) {
    return <img src={user.avatarUrl} alt="" className={`${classes} object-cover`} />;
  }
  return (
    <span className={`${classes} inline-flex items-center justify-center bg-indigo-100 font-semibold text-indigo-700`}>
      {initials(user)}
    </span>
  );
}
