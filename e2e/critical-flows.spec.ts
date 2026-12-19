import { expect, test } from '@playwright/test';

test.describe('Fluxos críticos e regras visuais — 5 Mundos', () => {
  test('redireciona rota protegida /projects para /login quando não autenticado', async ({
    page,
  }) => {
    await page.goto('/projects');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Entrar nos Arquivos' })).toBeVisible();
  });

  test('valida formulário de login e navega para cadastro e recuperação', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByText('Informe um e-mail válido.')).toBeVisible();

    await page.getByRole('link', { name: 'Cadastre-se' }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: 'Criar Conta de Cronista' })).toBeVisible();

    await page.getByRole('link', { name: 'Voltar para o login' }).click();
    await page.getByRole('link', { name: 'Esqueci minha senha' }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
  });

  test('design system: alterna tema Masmorra/Pergaminho e garante border-radius 0px em todos os elementos', async ({
    page,
  }) => {
    await page.goto('/design-system');
    await expect(page.getByRole('heading', { name: 'Sistema de Design — 5 Mundos' })).toBeVisible();

    // Alterna tema e verifica persistência após reload
    const toggleBtn = page.getByRole('button', { name: /Alternar para tema/i });
    const initialTheme = await page.locator('html').getAttribute('data-theme');
    await toggleBtn.click();
    const toggledTheme = await page.locator('html').getAttribute('data-theme');
    expect(toggledTheme).not.toBe(initialTheme);

    await page.reload();
    expect(await page.locator('html').getAttribute('data-theme')).toBe(toggledTheme);

    // Verifica em runtime que nenhum elemento visível possui border-radius diferente de 0px
    const nonSquareCount = await page.evaluate(() => {
      const elements = Array.from(document.querySelectorAll('*'));
      return elements.filter((el) => {
        const radius = window.getComputedStyle(el).borderRadius;
        return radius && radius !== '0px';
      }).length;
    });
    expect(nonSquareCount).toBe(0);
  });
});
