import React from 'react';

interface DetailSubHeadingProps {
  title: string;
  note?: string;
  id?: string;
}

/** 칸 안의 하위 제목(번호 없음). 예: 스킬 칸 안의 "성혼", "공명 체인". */
export const DetailSubHeading: React.FC<DetailSubHeadingProps> = ({ title, note, id }) => (
  <div id={id} className="mt-8 mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 first:mt-0">
    <h3 className="text-lg font-bold text-white">{title}</h3>
    {note && <span className="text-sm text-gray-400">{note}</span>}
  </div>
);

export default DetailSubHeading;
