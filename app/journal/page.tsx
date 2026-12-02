import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site-shell";
import { SiteImage } from "@/components/site-image";

export const metadata: Metadata = {
  title: "Journal",
  alternates: { canonical: "/journal" },
};

export default function Page() {
  return (
    <SiteShell sticky>
<div className="journal-page page-fade">
    <div className="block-gap">
      <h1>Journal</h1>
      <p className="journal-subtitle">My favorite photo projects over the years.</p>
    </div>

    {/* Ongoing Section */}
    {/* <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">Ongoing</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-ongoing">
        <div className="journal-card">
          <Link href="/journal/ongoing/faceless" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/people/people-the83rd.jpg" alt="Faceless" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Faceless</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/ongoing/worship" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Worship" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Worship</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/ongoing/east-garfield-park" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-theloopchicago1.jpg" alt="East Garfield Park" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">East Garfield Park</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/ongoing/logan-square" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-goodbyelogansquare1.jpg" alt="Logan Square" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Logan Square</div>
            </div>
          </Link>
        </div>
      </div>
      
    </div> */}

    {/* 2025 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2025</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2025/grand-teton-national-park" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Grand Teton" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Grand Teton National Park</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2025/gnaw-bone-camp" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Gnaw Bone Camp" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Gnaw Bone Camp</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2025/the-12th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 12th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 12th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2024 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2024</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2024/nye-24" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-nyetriptothestunkelfarm.jpg" alt="NYE" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">NYE</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2024/july-4th" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneys2013-yellowstonefalls.jpg" alt="4th of July" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">4th of July</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2024/the-11th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat2.jpg" alt="The 11th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 11th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2023 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2023</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2023/mexico-city" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Mexico City" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Mexico City</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2023/maine" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Maine" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Maine</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2023/shawnee-national-forest" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Shawnee National Forest" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Shawnee National Forest</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2023/the-10th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 10th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 10th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2022 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2022</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2022/hilton-head" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Hilton Head" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Hilton Head</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2022/shenandoah-national-park" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Shenandoah National Park" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Shenandoah National Park</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2022/the-9th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 9th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 9th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2021 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2021</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2021/4th-of-july" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneys2013-yellowstonefalls.jpg" alt="4th of July" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">4th of July</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2021/pana" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Pana" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Pana</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2020 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2020</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2020/magnolia" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Magnolia" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Magnolia</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2020/upper-peninsula-of-michigan" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Upper Peninsula of Michigan" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Upper Peninsula of Michigan</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2020/hank-and-vanessas-wedding" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Hank & Vanessa's Wedding" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Hank & Vanessa's Wedding</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2019 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2019</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2019/the-7th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 7th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 7th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2019/magnolia" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Magnolia" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Magnolia</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2019/maine" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Maine" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Maine</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2019/the-6th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 6th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 6th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2018 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2018</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2018/indiana-christmas" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Indiana Christmas" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Indiana Christmas</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/the-liturgists-gathering-minnesota" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="The Liturgists Gathering, Minnesota" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The Liturgists Gathering, Minnesota</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/tulum" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Tulum" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Tulum</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/nyc" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="NYC" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">NYC</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/special-olympics" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Special Olympics" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Special Olympics</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/washington-state" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Washington State" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Washington State</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/dj-slugo-documentary" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="DJ Slugo Documentary" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">DJ Slugo Documentary</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/the-5th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 5th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 5th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2018/sedona" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Sedona" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Sedona</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2017 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2017</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2017/nye-in-magnolia" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="NYE" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">NYE</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2017/new-camera-day-1" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="New Camera, Day 1" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">New Camera, Day 1</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2017/the-4th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 4th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 4th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2016 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2016</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2016/rabbit-island" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Rabbit Island" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Rabbit Island</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2016/catalina-island" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Catalina Island" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Catalina Island</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2015 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2015</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2015/the-4th-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 4th Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 4th Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2015/bethel-lutheran-church-125th-anniversary" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Bethel Lutheran Church 125th Anniversary" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Bethel Lutheran Church 125th Anniversary</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2015/bear-lake" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Bear Lake" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Bear Lake</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2015/arches-national-park" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Arches National Park" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Arches National Park</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2015/california-coast" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="California Coast" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">California Coast</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2015/night-sky-meetup" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Night Sky Meetup" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Night Sky Meetup</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2014 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2014</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2014/the-2nd-wolfpack-retreat" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-2016wolfpackretreat1.jpg" alt="The 2nd Wolfpack Retreat" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 2nd Wolfpack Retreat</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2014/rabbit-island" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Rabbit Island" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Rabbit Island</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2014/nicaragua" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Nicaragua" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Nicaragua</div>
            </div>
          </Link>
        </div>
      </div>
    </div>

    {/* 2012 Section */}
    <div className="journal-section">
      <div className="section-divider">
        <span className="section-label">2012</span>
        <div className="divider-line"></div>
      </div>
      <div className="journal-grid journal-grid-year">
        <div className="journal-card">
          <Link href="/journal/2012/the-83rd" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="The 83rd" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">The 83rd</div>
            </div>
          </Link>
        </div>
        <div className="journal-card">
          <Link href="/journal/2012/summer-journeys-tetons-trip" className="journal-link">
            <div className="journal-image-wrapper">
              <SiteImage src="/portfolio/places/places-summerjourneystetonstrip.jpg" alt="Summer Journeys Tetons Trip" className="journal-image"  fit="cover" sizes="(max-width: 1023px) 100vw, 40vw" />
              <div className="image-scrim"></div>
              <div className="image-title">Summer Journeys Tetons Trip</div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  </div>
    </SiteShell>
  );
}
