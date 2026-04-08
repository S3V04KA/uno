using Microsoft.AspNetCore.SignalR;
using UnoGame.Backend.Models;
using UnoGame.Backend.Services;

namespace UnoGame.Backend.Hubs;

public class UnoHub : Hub
{
    private readonly GameService _gameService;

    public UnoHub(GameService gameService)
    {
        _gameService = gameService;
    }

    public async Task JoinRoom(string roomName, string playerName)
    {
        Console.WriteLine($"JoinRoom called: {roomName}, {playerName}");
        await Groups.AddToGroupAsync(Context.ConnectionId, roomName);

        var player = _gameService.JoinRoom(roomName, playerName, Context.ConnectionId);
        _gameService.InitializeDeck(roomName);
        await SendGameStateToAllClients(roomName);
    }

    public async Task StartGame()
    {
        // Get room name from connection
        var roomName = _gameService.GetRoomByConnectionId(Context.ConnectionId);
        if (roomName != null)
        {
            var player = _gameService.GetPlayerByConnectionId(roomName, Context.ConnectionId);
            _gameService.StartGame(roomName);
            await SendGameStateToAllClients(roomName);
        }
    }

    public async Task PlayCard(int cardId, string? chosenColor = null)
    {
        var roomName = _gameService.GetRoomByConnectionId(Context.ConnectionId);
        if (roomName != null)
        {
            var player = _gameService.GetPlayerByConnectionId(roomName, Context.ConnectionId);
            if (player != null)
            {
                _gameService.PlayCard(roomName, player.Name, cardId, chosenColor);
                await SendGameStateToAllClients(roomName);
            }
        }
    }

    public async Task DrawCard()
    {
        var roomName = _gameService.GetRoomByConnectionId(Context.ConnectionId);
        if (roomName != null)
        {
            var player = _gameService.GetPlayerByConnectionId(roomName, Context.ConnectionId);
            if (player != null)
            {
                _gameService.DrawCard(roomName, player.Name);
                await SendGameStateToAllClients(roomName);
            }
        }
    }

    public async Task PassTurn()
    {
        var roomName = _gameService.GetRoomByConnectionId(Context.ConnectionId);
        if (roomName != null)
        {
            var player = _gameService.GetPlayerByConnectionId(roomName, Context.ConnectionId);
            if (player != null)
            {
                _gameService.PassTurn(roomName, player.Name);
                await SendGameStateToAllClients(roomName);
            }
        }
    }

    public async Task PlayerReady()
    {
        var roomName = _gameService.GetRoomByConnectionId(Context.ConnectionId);
        if (roomName != null)
        {
            var player = _gameService.GetPlayerByConnectionId(roomName, Context.ConnectionId);
            if (player != null)
            {
                player.Ready = !player.Ready;
                // Check if all players are ready
                if (_gameService.GetRoomPlayers(roomName).All(p => p.Ready))
                {
                    _gameService.StartGame(roomName);
                }
                await SendGameStateToAllClients(roomName);
            }
        }
    }

    private async Task SendGameStateToAllClients(string roomName)
    {
        var players = _gameService.GetRoomPlayers(roomName);
        foreach (var player in players)
        {
            await Clients.Client(player.ConnectionId).SendAsync("state", _gameService.GetGameState(roomName, player));
        }
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var roomName = _gameService.GetRoomByConnectionId(Context.ConnectionId);
        if (roomName != null)
        {
            _gameService.MarkPlayerDisconnected(roomName, Context.ConnectionId);
            await SendGameStateToAllClients(roomName);
        }
        await base.OnDisconnectedAsync(exception);
    }
}