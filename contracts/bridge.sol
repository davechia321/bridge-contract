// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract Bridge is Ownable {
    event Deposited(address from, address token, uint amount, uint toChain);

    function multiSend(
        address[] memory tokens,
        address[] memory tos,
        uint[] memory amounts
    ) external onlyOwner {
        require(
            tos.length == amounts.length && tokens.length == amounts.length,
            "Invalid paramter lengths"
        );
        for (uint i = 0; i < tos.length; i++) {
            if (tokens[i] == address(0)) {
                (bool success, ) = tos[i].call{value: amounts[i]}("");
                require(success, "transfer failed");
            } else IERC20(tokens[i]).transfer(tos[i], amounts[i]);
        }
    }

    function deposit(address token, uint amount, uint toChain) external {
        require(token != address(0), "Token can't be address zero");
        IERC20(token).transferFrom(msg.sender, address(this), amount);
        emit Deposited(msg.sender, token, amount, toChain);
    }

    function depositETH(uint amount, uint toChain) external payable {
        require(msg.value == amount, "Invalid amount");
        emit Deposited(msg.sender, address(0), amount, toChain);
    }

    receive() external payable {}

    fallback() external {}
}
