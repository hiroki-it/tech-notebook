---
title: 【IT技術の知見】Customer Gateway
description: Customer Gatewayの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Customer Gateway

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

AWS Site-to-Site VPN の接続先にあるカスタマーゲートウェイデバイスの情報を AWS に提供するリソースである。

> - [What is AWS Site-to-Site VPN? - AWS Site-to-Site VPN](https://docs.aws.amazon.com/vpn/latest/s2svpn/VPC_VPN.html)

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Site-to-Site VPN の VPN 接続には、接続先の機器情報を持つ AWS Customer Gateway と AWS Transit Gateway を指定する。

AWS Transit Gateway は、外部サーバーと Amazon VPC を接続する。

```mermaid
flowchart LR
    n0("外部サーバー")
    n1("AWS Customer Gateway")
    n2("AWS Transit Gateway")
    subgraph vpc["Amazon VPC"]
        n3("Amazon EC2")
    end

    n0 <-->|VPN ゲートウェイを経由し VPN 接続を利用する| n2
    n1 -.-|VPN 接続で指定する| n2
    n2 <-->|VPC アタッチメントを経由して接続する| n3
```

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する Hub and Spoke モジュールで Transit Gateway を作成し、AWS プロバイダーのリソースで Customer Gateway と VPN 接続を作成する。

`customer_gateway_ip` には、接続先の VPN ゲートウェイのパブリック IP アドレスを指定する。

```terraform
variable "customer_gateway_ip" {
  type = string
}

module "transit_gateway" {
  source  = "aws-ia/network-hubandspoke/aws"
  version = "3.2.0"

  identifier = "foo"

  network_definition = {
    type  = "CIDR"
    value = "10.0.0.0/8"
  }

  transit_gateway_attributes = {
    name = "foo-transit-gateway"
  }
}

resource "aws_customer_gateway" "main" {
  bgp_asn    = 65000
  ip_address = var.customer_gateway_ip
  type       = "ipsec.1"
}

resource "aws_vpn_connection" "main" {
  customer_gateway_id = aws_customer_gateway.main.id
  transit_gateway_id  = module.transit_gateway.transit_gateway.id
  type                = "ipsec.1"
}
```

> - [aws-ia/network-hubandspoke/aws (3.2.0) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/network-hubandspoke/aws/3.2.0)
> - [aws_customer_gateway - Terraform Registry](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/customer_gateway)
> - [aws_vpn_connection - Terraform Registry](https://registry.terraform.io/providers/hashicorp/aws/latest/docs/resources/vpn_connection)
