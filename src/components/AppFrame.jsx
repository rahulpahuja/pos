import React from 'react';
import { AppShell } from '@astryxdesign/core/AppShell';
import { TopNav, TopNavHeading } from '@astryxdesign/core/TopNav';
import { SideNav, SideNavSection, SideNavItem } from '@astryxdesign/core/SideNav';

import Icon from './Icon';
import { BRAND, FEATURE_SECTIONS } from '../brand';



export default function AppFrame({ currentTab, setCurrentTab, userProfile, confirmLogout, children }) {
    return (
        <AppShell
            contentPadding={6}
            topNav={
                <TopNav
                    heading={<TopNavHeading logo={<img src={BRAND.appIcon} alt="" width="24" height="24" />} heading={BRAND.name} />}
                    endContent={
                        <div className="app-frame-user">
                            <button type="button" className="app-frame-btn" onClick={() => setCurrentTab('profile')} aria-label="Open profile">
                                {userProfile.photoURL
                                    ? <img src={userProfile.photoURL} alt="" className="app-frame-avatar" />
                                    : <Icon name="account_circle" />}
                                <span>{userProfile.name}</span>
                            </button>
                            <button type="button" className="app-frame-btn" onClick={confirmLogout} aria-label="Log out">
                                <Icon name="logout" />
                            </button>
                        </div>
                    }
                />
            }
            sideNav={
                <SideNav collapsible>
                    {FEATURE_SECTIONS.map((section) => (
                        <SideNavSection key={section.title} title={section.title}>
                            {section.items.map((item) => (
                                <SideNavItem
                                    key={item.id}
                                    label={item.label}
                                    icon={<Icon name={item.icon} />}
                                    isSelected={currentTab === item.id}
                                    onClick={() => setCurrentTab(item.id)}
                                />
                            ))}
                        </SideNavSection>
                    ))}
                </SideNav>
            }
        >
            {children}
        </AppShell>
    );
}
