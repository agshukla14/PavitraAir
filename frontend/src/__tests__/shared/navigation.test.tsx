import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Navbar } from '@/shared/components/Navbar';
import { Footer } from '@/shared/components/Footer';
import { Logo } from '@/shared/components/Logo';
import { DemoBadge } from '@/shared/components/DemoBadge';
import { Sidebar } from '@/shared/components/Sidebar';
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher';

describe('Common Components & Navigation Suite', () => {
  it('renders Logo with tagline and handles click event', () => {
    const handleClick = vi.fn();
    render(<Logo size="lg" showTagline={true} onClick={handleClick} />);

    expect(screen.getByText(/Pavitra/i)).toBeInTheDocument();
    expect(screen.getByText(/Breathe Pure/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Pavitra/i));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders Navbar with desktop navigation and action buttons', () => {
    const handleNavigate = vi.fn();
    render(<Navbar onNavigate={handleNavigate} currentView="landing" />);

    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Features')).toBeInTheDocument();
    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByText('Get Started')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Login'));
    expect(handleNavigate).toHaveBeenCalledWith('login');

    fireEvent.click(screen.getByText('Get Started'));
    expect(handleNavigate).toHaveBeenCalledWith('dashboard');
  });

  it('toggles mobile menu on mobile hamburger click and navigates', () => {
    const handleNavigate = vi.fn();
    render(<Navbar onNavigate={handleNavigate} currentView="landing" />);

    const openMenu = () => {
      const toggle = screen.getByLabelText(/Toggle menu/i);
      fireEvent.click(toggle);
    };

    openMenu();
    const homeBtns = screen.getAllByRole('button', { name: 'Home' });
    fireEvent.click(homeBtns[homeBtns.length - 1]);
    expect(handleNavigate).toHaveBeenCalledWith('landing');

    openMenu();
    const featBtns = screen.getAllByRole('button', { name: 'Features' });
    fireEvent.click(featBtns[featBtns.length - 1]);

    openMenu();
    const howBtns = screen.getAllByRole('button', { name: 'How It Works' });
    fireEvent.click(howBtns[howBtns.length - 1]);

    openMenu();
    const aboutBtns = screen.getAllByRole('button', { name: 'About' });
    fireEvent.click(aboutBtns[aboutBtns.length - 1]);

    openMenu();
    const loginBtns = screen.getAllByRole('button', { name: 'Login' });
    fireEvent.click(loginBtns[loginBtns.length - 1]);
    expect(handleNavigate).toHaveBeenCalledWith('login');

    openMenu();
    const getStartedBtns = screen.getAllByRole('button', { name: 'Get Started' });
    fireEvent.click(getStartedBtns[getStartedBtns.length - 1]);
    expect(handleNavigate).toHaveBeenCalledWith('dashboard');
  });

  it('renders Footer with copyright and environmental commitment', () => {
    const handleNavigate = vi.fn();
    render(<Footer onNavigate={handleNavigate} />);

    expect(screen.getByText(/Dedicated to Clean Air & Net Zero/i)).toBeInTheDocument();
    expect(screen.getByText(/PavitraAir Technologies/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Live Dashboard'));
    expect(handleNavigate).toHaveBeenCalledWith('dashboard');
  });

  it('renders DemoBadge with default and custom labels', () => {
    render(<DemoBadge label="Synthetic Smog Scenario" variant="emerald" />);
    expect(screen.getByText('Synthetic Smog Scenario')).toBeInTheDocument();
  });

  it('renders Sidebar with active view selection', () => {
    const handleSelectTab = vi.fn();

    render(
      <Sidebar
        activeTab="dashboard"
        onSelectTab={handleSelectTab}
        isOpenMobile={true}
        onCloseMobile={vi.fn()}
        onNavigateLanding={vi.fn()}
      />
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Daily Action Planner')).toBeInTheDocument();
    expect(screen.getByText('Indoor Air Coach')).toBeInTheDocument();
    expect(screen.getByText('Impact Tracker')).toBeInTheDocument();
    expect(screen.getByText('What-If Simulator')).toBeInTheDocument();
    expect(screen.getByText('Community')).toBeInTheDocument();

    // Click on Daily Action Planner
    fireEvent.click(screen.getByText('Daily Action Planner'));
    expect(handleSelectTab).toHaveBeenCalledWith('action_planner');
  });

  it('renders Sidebar with user initials and role subtitle', () => {
    const mockUser = {
      full_name: 'Ayush Sharma',
      profile: { city: 'Mumbai' },
      lifestyle: { occupation: 'Doctor' },
    };

    const { rerender } = render(
      <Sidebar
        activeTab="dashboard"
        onSelectTab={vi.fn()}
        isOpenMobile={false}
        onCloseMobile={vi.fn()}
        onNavigateLanding={vi.fn()}
        user={mockUser as any}
      />
    );

    expect(screen.getByText('AS')).toBeInTheDocument();
    expect(screen.getByText(/Doctor \(Mumbai\)/i)).toBeInTheDocument();

    // User with only city
    rerender(
      <Sidebar
        activeTab="dashboard"
        onSelectTab={vi.fn()}
        isOpenMobile={false}
        onCloseMobile={vi.fn()}
        onNavigateLanding={vi.fn()}
        user={{ profile: { city: 'Pune' } } as any}
      />
    );
    expect(screen.getByText(/Urban Resident \(Pune\)/i)).toBeInTheDocument();

    // User with only occupation
    rerender(
      <Sidebar
        activeTab="dashboard"
        onSelectTab={vi.fn()}
        isOpenMobile={false}
        onCloseMobile={vi.fn()}
        onNavigateLanding={vi.fn()}
        user={{ lifestyle: { occupation: 'Researcher' } } as any}
      />
    );
    expect(screen.getByText('Researcher')).toBeInTheDocument();
  });

  it('renders LanguageSwitcher and switches languages', () => {
    render(<LanguageSwitcher />);
    const hiBtn = screen.getByLabelText(/Switch to हिंदी/i);
    fireEvent.click(hiBtn);
    const guBtn = screen.getByLabelText(/Switch to ગુજરાતી/i);
    fireEvent.click(guBtn);
    const enBtn = screen.getByLabelText(/Switch to English/i);
    fireEvent.click(enBtn);
  });

  it('Navbar non-landing view navigation and logo clicks', () => {
    const onNavigate = vi.fn();
    render(<Navbar onNavigate={onNavigate} currentView="login" />);

    fireEvent.click(screen.getByText('Features'));
    expect(onNavigate).toHaveBeenCalledWith('landing');

    fireEvent.click(screen.getByText('Pavitra'));
    expect(onNavigate).toHaveBeenCalledWith('landing');
  });
});
