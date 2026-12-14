import type { LiveUser } from '@empire/shared';
import { useState } from 'react';

/** A viewer's TikTok picture, or their initial when there is none. */
export function Avatar({ user, size, color }: { user: Pick<LiveUser, 'nickname' | 'avatarUrl'>; size: number; color?: string }) {
  const [broken, setBroken] = useState<string>();
  const style = { width: size, height: size, borderColor: color ?? '#f2c14e', fontSize: size * 0.42, borderWidth: size < 30 ? 2 : 3 };
  return user.avatarUrl && broken !== user.avatarUrl ? (
    <img className="avatar" style={style} src={user.avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setBroken(user.avatarUrl)} />
  ) : (
    <span className="avatar" style={style}>
      {[...user.nickname][0]?.toLocaleUpperCase('tr-TR')}
    </span>
  );
}
