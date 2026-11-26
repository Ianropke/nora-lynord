import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from './App';

describe('New Mini Games & SOTA Features Test Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('Renders Stav Ordet Game with scaffolding hint button', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('Pallet Town'));
    fireEvent.click(screen.getByText('Stav Ordet'));

    await waitFor(() => {
      expect(screen.getAllByText('_').length).toBeGreaterThan(0);
      expect(screen.getByLabelText('Få et bogstav-hint')).toBeInTheDocument();
    });
  });

  it('Renders Ord-Toget Game', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('Pallet Town'));
    fireEvent.click(screen.getByText('Ord-Toget'));

    expect(await screen.findByText('?')).toBeInTheDocument();
  });

  it('Renders Boss-Kamp Arena from World Menu', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('Pallet Town'));
    fireEvent.click(screen.getByText('Boss-Kamp: Lyn-Arena!'));

    expect(await screen.findByText(/100 HP/)).toBeInTheDocument();
    expect(screen.getByLabelText('Hør boss-ordet')).toBeInTheDocument();
  });

  it('Renders Sætnings-Detektiv contextual reading game', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('Pallet Town'));
    fireEvent.click(screen.getByText('Sætnings-Detektiv'));

    expect(await screen.findByText(/Hvilket ord passer ind i sætningen\?/)).toBeInTheDocument();
  });

  it('Renders Dagens Smart-Træning adaptive mission from Home Screen', async () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Dagens Smart-Træning/));

    expect(await screen.findByText(/Dagens Træning · 1 \//)).toBeInTheDocument();
  });

  it('Opens Præmieskab with Makker and Forældre-Indsigt tabs', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('Præmier'));

    expect(await screen.findByText('Stjerne-præmier')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Makker'));
    expect(await screen.findByText('Vælg din lærings-makker')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Forældre'));
    expect(await screen.findByText('Forældre-Indsigt')).toBeInTheDocument();
    expect(screen.getByText('Ingen data')).toBeInTheDocument();
  });
});
