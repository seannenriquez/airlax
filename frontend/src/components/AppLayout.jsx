import SideMenu from './SideMenu.jsx';

function AppLayout({ children }) {
    return (
        <div className="min-h-screen md:flex">
            <SideMenu />
            <div className="flex-1 min-w-0">
                {children}
            </div>
        </div>
    );
}

export default AppLayout;
