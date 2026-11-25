import { ChevronLeftIcon, ChevronRightIcon } from './Icons.jsx';

const ARROW_ICON_SIZE = 18;

function Pagination({ pageData, itemName, onChangePage }) {
    if (pageData === null || pageData.total === 0) {
        return null;
    }

    const currentPage = pageData.current_page;
    const lastPage = pageData.last_page;
    const isFirstPage = currentPage <= 1;
    const isLastPage = currentPage >= lastPage;

    return (
        <nav
            aria-label="Pages"
            className="pagination-bar fixed right-0 bottom-0 z-30 h-14 px-4 md:px-10 bg-background border-t border-border flex items-center justify-between gap-3 text-[13px]"
        >
            <span className="hidden md:inline text-muted-foreground tabular-nums">
                Showing {pageData.from}–{pageData.to} of {pageData.total} {itemName}
            </span>
            <span className="md:hidden flex gap-3 text-muted-foreground tabular-nums">
                <span>Page {currentPage} of {lastPage}</span>
                <span>{pageData.total} total</span>
            </span>
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={function goBack() {
                        onChangePage(currentPage - 1);
                    }}
                    disabled={isFirstPage}
                    aria-label="Previous page"
                    className="h-9 px-2 md:px-3 border border-border rounded-control font-medium flex items-center gap-1 disabled:text-disabled"
                >
                    <ChevronLeftIcon size={ARROW_ICON_SIZE} />
                    <span className="hidden md:inline">Previous</span>
                </button>
                <span className="hidden md:inline px-1 tabular-nums">Page {currentPage} of {lastPage}</span>
                <button
                    type="button"
                    onClick={function goForward() {
                        onChangePage(currentPage + 1);
                    }}
                    disabled={isLastPage}
                    aria-label="Next page"
                    className="h-9 px-2 md:px-3 border border-border rounded-control font-medium flex items-center gap-1 disabled:text-disabled"
                >
                    <span className="hidden md:inline">Next</span>
                    <ChevronRightIcon size={ARROW_ICON_SIZE} />
                </button>
            </div>
        </nav>
    );
}

export default Pagination;
