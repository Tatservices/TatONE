import puppeteer from 'puppeteer';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export interface ScreenshotConfig {
  url: string;
  filename: string;
  selector?: string;
  waitFor?: number;
  viewport?: {
    width: number;
    height: number;
  };
}

export class ScreenshotGenerator {
  private browser: any = null;

  async init() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu',
          '--window-size=1366,768'
        ]
      });
    }
  }

  async captureScreenshot(config: ScreenshotConfig): Promise<string> {
    await this.init();
    
    const page = await this.browser.newPage();
    
    try {
      // Set viewport
      await page.setViewport(config.viewport || { width: 1366, height: 768 });
      
      // Navigate to URL
      await page.goto(config.url, { 
        waitUntil: 'networkidle2',
        timeout: 30000
      });
      
      // Wait for specific selector if provided
      if (config.selector) {
        await page.waitForSelector(config.selector, { timeout: 10000 });
      }
      
      // Additional wait time if specified
      if (config.waitFor) {
        await page.waitForTimeout(config.waitFor);
      }
      
      // Ensure screenshots directory exists
      const screenshotsDir = join(process.cwd(), 'screenshots');
      try {
        await mkdir(screenshotsDir, { recursive: true });
      } catch (err) {
        // Directory might already exist, ignore error
      }
      
      // Capture screenshot
      const screenshotPath = join(screenshotsDir, config.filename);
      const screenshot = await page.screenshot({
        path: screenshotPath,
        fullPage: false,
        type: 'png'
      });
      
      console.log(`Screenshot saved: ${screenshotPath}`);
      return screenshotPath;
      
    } finally {
      await page.close();
    }
  }

  async captureMultipleScreenshots(configs: ScreenshotConfig[]): Promise<string[]> {
    const results: string[] = [];
    
    for (const config of configs) {
      try {
        const path = await this.captureScreenshot(config);
        results.push(path);
      } catch (error) {
        console.error(`Failed to capture ${config.filename}:`, error);
        results.push(`Error: ${config.filename}`);
      }
    }
    
    return results;
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

// Helper function to get base URL
export function getBaseUrl(): string {
  const port = process.env.PORT || 5000;
  return `http://localhost:${port}`;
}

// Predefined screenshot configurations for user manual
export function getUserManualScreenshots(): ScreenshotConfig[] {
  const baseUrl = getBaseUrl();
  
  return [
    {
      url: baseUrl,
      filename: 'login.png',
      selector: '.login-form, form[data-testid="login-form"], .auth-container',
      waitFor: 2000
    },
    {
      url: `${baseUrl}/dashboard`,
      filename: 'dashboard.png',
      selector: '.dashboard-container, [data-testid="dashboard"]',
      waitFor: 3000
    },
    {
      url: `${baseUrl}/enquiries`,
      filename: 'enquiries.png',
      selector: '.enquiries-container, [data-testid="enquiries-page"]',
      waitFor: 2000
    },
    {
      url: `${baseUrl}/partners`,
      filename: 'partners.png',
      selector: '.partners-container, [data-testid="partners-page"]',
      waitFor: 2000
    },
    {
      url: `${baseUrl}/clients`,
      filename: 'client_profile.png',
      selector: '.clients-container, [data-testid="clients-page"]',
      waitFor: 2000
    },
    {
      url: `${baseUrl}/tickets`,
      filename: 'tickets.png',
      selector: '.tickets-container, [data-testid="tickets-page"]',
      waitFor: 2000
    },
    {
      url: `${baseUrl}/rentals`,
      filename: 'rentals.png',
      selector: '.rentals-container, [data-testid="rentals-page"]',
      waitFor: 2000
    },
    {
      url: `${baseUrl}/billing`,
      filename: 'billing.png',
      selector: '.billing-container, [data-testid="billing-page"]',
      waitFor: 2000
    }
  ];
}