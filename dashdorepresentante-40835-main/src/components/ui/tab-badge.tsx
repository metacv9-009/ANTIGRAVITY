interface Props {
  count: number;
}

export const TabBadge = ({ count }: Props) => {
  if (!count || count <= 0) return null;
  return (
    <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white animate-pulse shadow-sm">
      {count > 99 ? "99+" : count}
    </span>
  );
};
