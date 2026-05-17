/**
 * 分页栏组件
 * 带页码生成和统计信息的分页控件
 */

import { Pagination } from '@heroui/react';

interface PaginationBarProps {
  /** 当前页码 */
  page: number;
  /** 总页数 */
  totalPages: number;
  /** 总记录数 */
  total: number;
  /** 页码变更回调 */
  onChange: (page: number) => void;
  /** 最多显示多少个页码按钮 */
  maxVisible?: number;
}

export function PaginationBar({ page, totalPages, total, onChange, maxVisible = 5 }: PaginationBarProps) {
  const generatePageNumbers = () => {
    const pages: number[] = [];

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (page <= 3) {
      for (let i = 1; i <= maxVisible; i++) pages.push(i);
    } else if (page >= totalPages - 2) {
      for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
    } else {
      for (let i = page - 2; i <= page + 2; i++) pages.push(i);
    }

    return pages;
  };

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-[#3a3a5a]">
      <Pagination size="sm">
        <Pagination.Summary>共 {total} 条记录</Pagination.Summary>
        <Pagination.Content>
          <Pagination.Item>
            <Pagination.Previous isDisabled={page === 1} onPress={() => onChange(page - 1)}>
              <Pagination.PreviousIcon />
            </Pagination.Previous>
          </Pagination.Item>

          {generatePageNumbers().map((pageNum) => (
            <Pagination.Item key={pageNum}>
              <Pagination.Link isActive={page === pageNum} onPress={() => onChange(pageNum)}>
                {pageNum}
              </Pagination.Link>
            </Pagination.Item>
          ))}

          {totalPages > maxVisible && page < totalPages - 2 && (
            <Pagination.Item>
              <Pagination.Ellipsis />
            </Pagination.Item>
          )}

          <Pagination.Item>
            <Pagination.Next isDisabled={page === totalPages} onPress={() => onChange(page + 1)}>
              <Pagination.NextIcon />
            </Pagination.Next>
          </Pagination.Item>
        </Pagination.Content>
      </Pagination>
    </div>
  );
}