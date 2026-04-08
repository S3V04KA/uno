import { HubConnection, HubConnectionBuilder } from '@microsoft/signalr';
import type { GameState } from '../types/game';

export class GameService {
  private connection: HubConnection;
  private stateUpdateCallback?: (state: GameState) => void;
  private connectedCallback?: () => void;

  constructor() {
    this.connection = new HubConnectionBuilder()
      .withUrl('/api/unoHub')
      .withAutomaticReconnect()
      .build();

    this.connection.on('state', (state: GameState) => {
      console.log('Received state:', state);
      if (this.stateUpdateCallback) {
        this.stateUpdateCallback(state);
      }
    });

    this.connection.onclose(() => console.log('Connection closed'));
    this.connection.onreconnecting(() => console.log('Reconnecting...'));
    this.connection.onreconnected(() => {
      console.log('Reconnected');
      if (this.connectedCallback) {
        this.connectedCallback();
      }
    });
  }

  async start(): Promise<void> {
    console.log('Starting SignalR connection...');
    try {
      await this.connection.start();
      console.log('SignalR connection started, state:', this.connection.state);
      if (this.connectedCallback) {
        this.connectedCallback();
      }
    } catch (error) {
      console.error('SignalR connection failed:', error);
      throw error;
    }
  }

  async joinRoom(roomName: string, playerName: string): Promise<void> {
    console.log('Joining room:', roomName, playerName);
    await this.connection.invoke('JoinRoom', roomName, playerName);
    console.log('Join room invoked');
  }

  async startGame(): Promise<void> {
    await this.connection.invoke('StartGame');
  }

  async playCard(cardId: number, chosenColor?: string): Promise<void> {
    console.log('Invoking PlayCard:', cardId, chosenColor, 'Connection state:', this.connection.state);
    if (this.connection.state !== 'Connected') {
      throw new Error('SignalR not connected');
    }
    try {
      await this.connection.invoke('PlayCard', cardId, chosenColor);
      console.log('PlayCard invoked successfully');
    } catch (error) {
      console.error('PlayCard invoke failed:', error);
      throw error;
    }
  }

  async drawCard(): Promise<void> {
    console.log('Invoking DrawCard, Connection state:', this.connection.state);
    if (this.connection.state !== 'Connected') {
      throw new Error('SignalR not connected');
    }
    try {
      await this.connection.invoke('DrawCard');
      console.log('DrawCard invoked successfully');
    } catch (error) {
      console.error('DrawCard invoke failed:', error);
      throw error;
    }
  }

  async passTurn(): Promise<void> {
    console.log('Invoking PassTurn, Connection state:', this.connection.state);
    if (this.connection.state !== 'Connected') {
      throw new Error('SignalR not connected');
    }
    try {
      await this.connection.invoke('PassTurn');
      console.log('PassTurn invoked successfully');
    } catch (error) {
      console.error('PassTurn invoke failed:', error);
      throw error;
    }
  }

  async playerReady(): Promise<void> {
    console.log('Invoking PlayerReady, Connection state:', this.connection.state);
    if (this.connection.state !== 'Connected') {
      throw new Error('SignalR not connected');
    }
    try {
      await this.connection.invoke('PlayerReady');
      console.log('PlayerReady invoked successfully');
    } catch (error) {
      console.error('PlayerReady invoke failed:', error);
      throw error;
    }
  }

  onStateUpdate(callback: (state: GameState) => void): void {
    this.stateUpdateCallback = callback;
  }

  onConnected(callback: () => void): void {
    this.connectedCallback = callback;
  }

  async stop(): Promise<void> {
    await this.connection.stop();
  }

  async getAvailableRooms(): Promise<string[]> {
    const response = await fetch('/api/rooms');
    if (!response.ok) {
      throw new Error('Failed to fetch available rooms');
    }
    return await response.json();
  }
}